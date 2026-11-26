import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';

import type { AccessContext } from '../../common/access';
import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { TimesheetEntity } from './entities/timesheet.entity';

/** timesheets: owner/admin read; all writes go through the HR workflow (resources.md). */
export const TIMESHEET_POLICY: ResourcePolicy = {
  read: ['owner', 'admin'],
  create: 'workflow',
  update: 'workflow',
  remove: 'workflow',
  archive: 'none',
  ownerColumn: 'userId',
};

export interface LogTimeInput {
  workDate: string;
  hours: number;
  projectId?: string | null;
  taskId?: string | null;
  description: string;
  billable?: boolean;
}

/** hr_guard_time (week lock) + hr_guard_payroll_time, shared by log and remove. */
export async function assertTimeEditable(
  manager: EntityManager,
  userId: string,
  workDate: string,
): Promise<void> {
  const week = await manager.query<{ status: string }[]>(
    `SELECT status FROM hr_weeks
      WHERE user_id = $1 AND week_start = date_trunc('week', $2::date)::date`,
    [userId, workDate],
  );
  if (week[0] && ['submitted', 'approved'].includes(week[0].status)) {
    throw new ConflictException('This week is locked');
  }
  const locked = await manager.query<{ ok: boolean }[]>(
    `SELECT EXISTS (
       SELECT 1 FROM payroll_items i JOIN payroll_runs r ON r.id = i.run_id
        WHERE i.user_id = $1 AND r.status IN ('approved', 'paid')
          AND $2::date >= r.period AND $2::date < r.period + interval '1 month') AS ok`,
    [userId, workDate],
  );
  if (locked[0]?.ok) {
    throw new ConflictException(
      'Time included in approved payroll cannot be changed',
    );
  }
}

@Injectable()
export class TimesheetsService extends BaseCrudService<TimesheetEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: TimesheetEntity,
      policy: TIMESHEET_POLICY,
      searchColumns: ['description'],
    });
  }

  /** hr_action('log_time') with the guard triggers inlined. */
  async logTime(
    access: AccessContext,
    input: LogTimeInput,
  ): Promise<{ id: string }> {
    const today = new Date().toISOString().slice(0, 10);
    if (!input.description?.trim()) {
      throw new BadRequestException('Describe the work performed');
    }
    if (!(input.hours > 0) || input.hours > 24 || input.workDate > today) {
      throw new BadRequestException(
        'Log valid hours before submitting for approval',
      );
    }
    return this.dataSource.transaction(async (manager) => {
      const [employee] = await manager.query<{ id: string }[]>(
        `SELECT id FROM employees
          WHERE user_id = $1 AND employment_status IN ('active', 'probation')`,
        [access.userId],
      );
      if (!employee) {
        throw new ConflictException(
          'HR must link an active employee record to your account first',
        );
      }
      if (input.taskId) {
        const task = await manager.query<{ id: string }[]>(
          `SELECT id FROM tasks WHERE id = $1 AND project_id = $2`,
          [input.taskId, input.projectId ?? null],
        );
        if (task.length === 0) {
          throw new BadRequestException(
            'Task must belong to the selected project',
          );
        }
      }
      await assertTimeEditable(manager, access.userId, input.workDate);
      const daily = await manager.query<{ total: string }[]>(
        `SELECT COALESCE(sum(hours), 0) AS total FROM timesheets
          WHERE user_id = $1 AND work_date = $2`,
        [access.userId, input.workDate],
      );
      if (Number(daily[0].total) + input.hours > 24) {
        throw new BadRequestException('Daily hours cannot exceed 24');
      }
      const [row] = await manager.query<{ id: string }[]>(
        `INSERT INTO timesheets
           (user_id, employee_id, work_date, hours, project_id, task_id, description, billable, approved)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, false)
         RETURNING id`,
        [
          access.userId,
          employee.id,
          input.workDate,
          input.hours,
          input.projectId ?? null,
          input.taskId ?? null,
          input.description,
          input.billable ?? false,
        ],
      );
      return { id: row.id };
    });
  }

  /** hr_action('remove_time'). */
  async removeTime(access: AccessContext, id: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const [sheet] = await manager.query<{ work_date: string }[]>(
        `SELECT work_date FROM timesheets WHERE id = $1 AND user_id = $2`,
        [id, access.userId],
      );
      if (!sheet) {
        throw new NotFoundException('Timesheet not found');
      }
      await assertTimeEditable(manager, access.userId, sheet.work_date);
      await manager.query(
        `DELETE FROM timesheets WHERE id = $1 AND user_id = $2`,
        [id, access.userId],
      );
    });
  }
}
