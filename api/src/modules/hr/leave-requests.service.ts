import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';

import type { AccessContext } from '../../common/access';
import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { AppRole } from '../../constants';
import { NotificationsService } from '../notifications/notifications.service';
import { workdays } from '../payroll/calc/workdays';
import { LeaveRequestEntity } from './entities/leave-request.entity';

/** leave-requests: owner/admin read; request/review/cancel go through the workflow (resources.md). */
export const LEAVE_REQUEST_POLICY: ResourcePolicy = {
  read: ['owner', 'admin'],
  create: 'workflow',
  update: 'workflow',
  remove: 'none',
  archive: 'none',
  ownerColumn: 'userId',
};

const LEAVE_TYPES = [
  'annual',
  'sick',
  'maternity',
  'paternity',
  'compassionate',
  'unpaid',
];

export interface RequestLeaveInput {
  leaveType: string;
  startDate: string;
  endDate: string;
  reason?: string | null;
}

/** hr_leave_payroll_lock: leave overlapping an approved/paid payroll period is blocked. */
async function assertNotPayrollLocked(
  manager: EntityManager,
  userId: string,
  startDate: string,
  endDate: string,
): Promise<void> {
  const locked = await manager.query<{ ok: boolean }[]>(
    `SELECT EXISTS (
       SELECT 1 FROM payroll_items i JOIN payroll_runs r ON r.id = i.run_id
        WHERE i.user_id = $1 AND r.status IN ('approved', 'paid')
          AND $2::date < r.period + interval '1 month' AND $3::date >= r.period) AS ok`,
    [userId, startDate, endDate],
  );
  if (locked[0]?.ok) {
    throw new ConflictException(
      'Leave included in approved payroll requires a separately reviewed payroll correction',
    );
  }
}

@Injectable()
export class LeaveRequestsService extends BaseCrudService<LeaveRequestEntity> {
  constructor(
    dataSource: DataSource,
    private readonly notifications: NotificationsService,
  ) {
    super(dataSource, {
      entity: LeaveRequestEntity,
      policy: LEAVE_REQUEST_POLICY,
      searchColumns: ['leaveType', 'reason'],
    });
  }

  /** hr_action('request_leave') + hr_leave_payroll_lock. */
  async requestLeave(
    access: AccessContext,
    input: RequestLeaveInput,
  ): Promise<{ id: string }> {
    return this.inTransaction(access, async (write) => {
      const { manager } = write;
      const [employee] = await manager.query<
        { id: string; annual_leave_days: string }[]
      >(
        `SELECT id, annual_leave_days FROM employees
          WHERE user_id = $1 AND employment_status IN ('active', 'probation') FOR UPDATE`,
        [access.userId],
      );
      if (!employee) {
        throw new ConflictException(
          'An active linked employee record is required',
        );
      }
      if (
        input.endDate < input.startDate ||
        input.endDate.slice(0, 4) !== input.startDate.slice(0, 4)
      ) {
        throw new BadRequestException(
          'Choose a date range within one calendar year',
        );
      }
      if (!LEAVE_TYPES.includes(input.leaveType)) {
        throw new BadRequestException('Invalid leave type');
      }
      const holidayRows = await manager.query<{ date: string }[]>(
        `SELECT to_char(date, 'YYYY-MM-DD') AS date FROM holidays WHERE date BETWEEN $1 AND $2`,
        [input.startDate, input.endDate],
      );
      const holidays = new Set(holidayRows.map((row) => row.date));
      const days = workdays(input.startDate, input.endDate, holidays);
      if (days === 0) {
        throw new BadRequestException('Select at least one working day');
      }
      const overlap = await manager.query<{ id: string }[]>(
        `SELECT id FROM leave_requests
          WHERE user_id = $1 AND status IN ('pending', 'approved')
            AND start_date <= $3 AND end_date >= $2 LIMIT 1`,
        [access.userId, input.startDate, input.endDate],
      );
      if (overlap.length > 0) {
        throw new ConflictException('Dates overlap an existing request');
      }
      if (input.leaveType === 'annual') {
        const [used] = await manager.query<{ total: string }[]>(
          `SELECT COALESCE(sum(days), 0) AS total FROM leave_requests
            WHERE employee_id = $1 AND leave_type = 'annual'
              AND status IN ('pending', 'approved')
              AND extract(year FROM start_date) = extract(year FROM $2::date)`,
          [employee.id, input.startDate],
        );
        if (Number(used.total) + days > Number(employee.annual_leave_days)) {
          throw new ConflictException('Annual leave entitlement exceeded');
        }
      }
      await assertNotPayrollLocked(
        manager,
        access.userId,
        input.startDate,
        input.endDate,
      );
      const [row] = await manager.query<{ id: string }[]>(
        `INSERT INTO leave_requests
           (employee_id, user_id, leave_type, start_date, end_date, days, reason, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')
         RETURNING id`,
        [
          employee.id,
          access.userId,
          input.leaveType,
          input.startDate,
          input.endDate,
          days,
          input.reason ?? null,
        ],
      );
      await this.notifications.notifyRoles(
        write,
        [AppRole.SUPER_ADMIN, AppRole.MANAGING_DIRECTOR],
        {
          title: 'Leave awaiting review',
          body: input.reason ?? null,
          link: '/app/hr',
          category: 'hr',
          email: true,
        },
      );
      return { id: row.id };
    });
  }

  /** hr_action('review_leave'). */
  async reviewLeave(
    access: AccessContext,
    id: string,
    decision: string,
    note?: string | null,
  ): Promise<void> {
    await this.inTransaction(access, async (write) => {
      const { manager } = write;
      const [leave] = await manager.query<
        {
          id: string;
          user_id: string;
          status: string;
          start_date: string;
          end_date: string;
        }[]
      >(
        `SELECT id, user_id, status, start_date, end_date
           FROM leave_requests WHERE id = $1 FOR UPDATE`,
        [id],
      );
      if (
        !leave ||
        leave.status !== 'pending' ||
        leave.user_id === access.userId ||
        !['approved', 'rejected'].includes(decision)
      ) {
        throw new ConflictException('Review another employee’s pending leave');
      }
      await assertNotPayrollLocked(
        manager,
        leave.user_id,
        leave.start_date,
        leave.end_date,
      );
      await manager.query(
        `UPDATE leave_requests
            SET status = $2, decision_note = $3, decided_by = $4, decided_at = now()
          WHERE id = $1`,
        [id, decision, note ?? null, access.userId],
      );
      await this.notifications.notifyUsers(write, [leave.user_id], {
        title: `Leave ${decision}`,
        body: note ?? null,
        link: '/app/hr',
        category: 'hr',
        email: true,
      });
    });
  }

  /** hr_action('cancel_leave'). */
  async cancelLeave(access: AccessContext, id: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const today = new Date().toISOString().slice(0, 10);
      const [leave] = await manager.query<
        { id: string; user_id: string; status: string; start_date: string }[]
      >(
        `SELECT id, user_id, status, start_date::text AS start_date FROM leave_requests WHERE id = $1 FOR UPDATE`,
        [id],
      );
      if (
        !leave ||
        leave.user_id !== access.userId ||
        !['pending', 'approved'].includes(leave.status) ||
        leave.start_date <= today
      ) {
        throw new ConflictException('Only your future leave can be cancelled');
      }
      await manager.query(
        `UPDATE leave_requests SET status = 'cancelled' WHERE id = $1`,
        [id],
      );
    });
  }
}
