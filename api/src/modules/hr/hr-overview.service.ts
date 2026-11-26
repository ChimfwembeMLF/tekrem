import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import type { AccessContext } from '../../common/access';
import { EmployeeEntity } from './entities/employee.entity';
import { TimesheetEntity } from './entities/timesheet.entity';
import { HrWeekEntity } from './entities/hr-week.entity';
import { LeaveRequestEntity } from './entities/leave-request.entity';

/**
 * Ports the `hrOptions` query bundle (client/src/lib/hr/data.ts) as one access-scoped payload:
 * admins see everyone, everyone else sees only their own HR records (former RLS).
 */
@Injectable()
export class HrOverviewService {
  constructor(private readonly dataSource: DataSource) {}

  async getOverview(access: AccessContext) {
    const admin = access.isAdmin;
    const mine = admin ? {} : { userId: access.userId };

    const [employees, time, weeks, leave, projects, tasks, profiles, roles] =
      await Promise.all([
        this.dataSource.getRepository(EmployeeEntity).find({
          where: mine,
          order: { fullName: 'ASC' },
        }),
        this.dataSource.getRepository(TimesheetEntity).find({
          where: mine,
          order: { workDate: 'DESC' },
          take: 1000,
        }),
        this.dataSource.getRepository(HrWeekEntity).find({
          where: mine,
          order: { weekStart: 'DESC' },
          take: 1000,
        }),
        this.dataSource.getRepository(LeaveRequestEntity).find({
          where: mine,
          order: { startDate: 'DESC' },
          take: 1000,
        }),
        this.dataSource.query(
          `SELECT id, name FROM projects WHERE archived_at IS NULL ORDER BY name`,
        ),
        this.dataSource.query(
          `SELECT id, title, project_id AS "projectId" FROM tasks ORDER BY title`,
        ),
        this.dataSource.query(
          `SELECT id, full_name AS "fullName" FROM users ORDER BY full_name`,
        ),
        this.dataSource.query(
          `SELECT user_id AS "userId", role FROM user_roles`,
        ),
      ]);

    // Payroll runs/items: admins see all; owners see only paid runs with their own item.
    const runs = admin
      ? await this.dataSource.query(
          `SELECT * FROM payroll_runs ORDER BY period DESC`,
        )
      : await this.dataSource.query(
          `SELECT r.* FROM payroll_runs r
            WHERE r.status = 'paid'
              AND EXISTS (SELECT 1 FROM payroll_items i WHERE i.run_id = r.id AND i.user_id = $1)
            ORDER BY r.period DESC`,
          [access.userId],
        );
    const items = admin
      ? await this.dataSource.query(`SELECT * FROM payroll_items`)
      : await this.dataSource.query(
          `SELECT i.* FROM payroll_items i JOIN payroll_runs r ON r.id = i.run_id
            WHERE i.user_id = $1 AND r.status = 'paid'`,
          [access.userId],
        );

    return {
      uid: access.userId,
      admin,
      employees,
      time,
      weeks,
      leave,
      runs,
      items,
      projects,
      tasks,
      profiles,
      roles,
    };
  }
}
