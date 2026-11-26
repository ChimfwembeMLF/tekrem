import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { DataSource } from 'typeorm';

import type { AccessContext } from '../../common/access';
import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { AppRole } from '../../constants';
import { NotificationsService } from '../notifications/notifications.service';
import { HrWeekEntity } from './entities/hr-week.entity';

/** hr-weeks: owner/admin read; submit/review go through the workflow (resources.md). */
export const HR_WEEK_POLICY: ResourcePolicy = {
  read: ['owner', 'admin'],
  create: 'workflow',
  update: 'workflow',
  remove: 'none',
  archive: 'none',
  ownerColumn: 'userId',
};

@Injectable()
export class HrWeeksService extends BaseCrudService<HrWeekEntity> {
  constructor(
    dataSource: DataSource,
    private readonly notifications: NotificationsService,
  ) {
    super(dataSource, {
      entity: HrWeekEntity,
      policy: HR_WEEK_POLICY,
      searchColumns: ['status'],
    });
  }

  /** hr_action('submit_week'). */
  async submitWeek(access: AccessContext, weekStart: string): Promise<void> {
    await this.inTransaction(access, async (write) => {
      const { manager } = write;
      const [monday] = await manager.query<{ ok: boolean }[]>(
        `SELECT $1::date = date_trunc('week', $1::date)::date AS ok`,
        [weekStart],
      );
      if (!monday?.ok) {
        throw new BadRequestException('Week must start Monday');
      }
      await manager.query(
        `SELECT 1 FROM employees WHERE user_id = $1 FOR UPDATE`,
        [access.userId],
      );
      const logged = await manager.query<{ id: string }[]>(
        `SELECT id FROM timesheets
          WHERE user_id = $1 AND work_date BETWEEN $2 AND $2::date + 6 LIMIT 1`,
        [access.userId, weekStart],
      );
      if (logged.length === 0) {
        throw new BadRequestException('Log hours before submitting');
      }
      const inserted = await manager.query<{ id: string }[]>(
        `INSERT INTO hr_weeks (user_id, week_start, status, submitted_at)
         VALUES ($1, $2, 'submitted', now())
         ON CONFLICT (user_id, week_start) DO UPDATE
           SET status = 'submitted', submitted_at = now(), note = NULL
           WHERE hr_weeks.status IN ('draft', 'returned')
         RETURNING id`,
        [access.userId, weekStart],
      );
      if (inserted.length === 0) {
        throw new ConflictException('Week already submitted');
      }
      await this.notifications.notifyRoles(
        write,
        [AppRole.SUPER_ADMIN, AppRole.MANAGING_DIRECTOR],
        {
          title: 'Timesheet awaiting review',
          body: weekStart,
          link: '/app/hr',
          category: 'hr',
        },
      );
    });
  }

  /** hr_action('review_week') + trg_timesheet_approval. */
  async reviewWeek(
    access: AccessContext,
    weekId: string,
    decision: string,
    note?: string | null,
  ): Promise<void> {
    await this.inTransaction(access, async (write) => {
      const { manager } = write;
      const [week] = await manager.query<
        { id: string; user_id: string; status: string; week_start: string }[]
      >(
        `SELECT id, user_id, status, week_start FROM hr_weeks WHERE id = $1 FOR UPDATE`,
        [weekId],
      );
      if (
        !week ||
        week.status !== 'submitted' ||
        week.user_id === access.userId ||
        !['approved', 'returned'].includes(decision)
      ) {
        throw new ConflictException('Review another employee’s submitted week');
      }
      if (decision === 'returned' && !note?.trim()) {
        throw new BadRequestException('Explain the correction required');
      }
      await manager.query(
        `UPDATE hr_weeks SET status = $2, note = $3, reviewed_by = $4, reviewed_at = now()
          WHERE id = $1`,
        [weekId, decision, note ?? null, access.userId],
      );
      const approved = decision === 'approved';
      await manager.query(
        `UPDATE timesheets
            SET approved = $4,
                approved_by = CASE WHEN $4 THEN $3::uuid ELSE NULL END,
                approved_at = CASE WHEN $4 THEN now() ELSE NULL END
          WHERE user_id = $1 AND work_date BETWEEN $2 AND $2::date + 6`,
        [week.user_id, week.week_start, access.userId, approved],
      );
      await this.notifications.notifyUsers(write, [week.user_id], {
        title: `Timesheet ${decision}`,
        body: note ?? null,
        link: '/app/time',
        category: 'hr',
      });
    });
  }
}
