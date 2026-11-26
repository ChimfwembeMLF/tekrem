import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DataSource, type EntityManager } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { EmployeeEntity } from './entities/employee.entity';

/** employees: owner/admin read; writes go through the HR workflow; delete is admin (resources.md). */
export const EMPLOYEE_POLICY: ResourcePolicy = {
  read: ['owner', 'admin'],
  create: 'workflow',
  update: 'workflow',
  remove: ['admin'],
  archive: 'none',
  ownerColumn: 'userId',
};

export interface OnboardInput {
  fullName: string;
  email?: string | null;
  userId?: string | null;
  department?: string | null;
  jobTitle?: string | null;
  hireDate?: string | null;
  salary: number;
  annualLeaveDays: number;
}

/** True when the user holds any non-customer role (former is_staff). */
export async function isStaffUser(
  manager: EntityManager,
  userId: string,
): Promise<boolean> {
  const rows = await manager.query<{ ok: boolean }[]>(
    `SELECT EXISTS (SELECT 1 FROM user_roles WHERE user_id = $1 AND role <> 'customer') AS ok`,
    [userId],
  );
  return rows[0]?.ok ?? false;
}

@Injectable()
export class EmployeesService extends BaseCrudService<EmployeeEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: EmployeeEntity,
      policy: EMPLOYEE_POLICY,
      searchColumns: ['fullName', 'employeeNumber'],
    });
  }

  /** hr_action('onboard'). */
  async onboard(input: OnboardInput): Promise<{ id: string }> {
    if (
      !input.fullName?.trim() ||
      !(input.salary >= 0) ||
      !(input.annualLeaveDays >= 0)
    ) {
      throw new BadRequestException(
        'Check employee name, salary and leave entitlement',
      );
    }
    return this.dataSource.transaction(async (manager) => {
      if (input.userId) {
        const linkable =
          (await isStaffUser(manager, input.userId)) &&
          !(await this.hasEmployee(manager, input.userId));
        if (!linkable) {
          throw new BadRequestException('Choose an unlinked staff account');
        }
      }
      const [row] = await manager.query<{ id: string }[]>(
        `INSERT INTO employees
           (employee_number, full_name, email, user_id, department, job_title,
            hire_date, salary, annual_leave_days, employment_status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'probation')
         RETURNING id`,
        [
          `EMP-${randomUUID().slice(0, 8)}`,
          input.fullName.trim(),
          input.email ?? null,
          input.userId ?? null,
          input.department ?? null,
          input.jobTitle ?? null,
          input.hireDate ?? null,
          input.salary,
          input.annualLeaveDays,
        ],
      );
      return { id: row.id };
    });
  }

  /** hr_action('employment'). */
  async setEmployment(id: string, status: string): Promise<void> {
    if (status !== 'active' && status !== 'terminated') {
      throw new BadRequestException('Invalid transition');
    }
    await this.dataSource.query(
      `UPDATE employees SET employment_status = $2
        WHERE id = $1 AND employment_status IN ('probation', 'active', 'suspended')`,
      [id, status],
    );
  }

  /** hr_link_employee. */
  async link(employeeId: string, accountId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await manager.query(`SELECT 1 FROM employees WHERE id = $1 FOR UPDATE`, [
        employeeId,
      ]);
      const taken = await manager.query<{ id: string }[]>(
        `SELECT id FROM employees WHERE user_id = $1 AND id <> $2`,
        [accountId, employeeId],
      );
      if (!(await isStaffUser(manager, accountId)) || taken.length > 0) {
        throw new BadRequestException('Choose an unlinked staff account');
      }
      const updated = await manager.query<{ id: string }[]>(
        `UPDATE employees SET user_id = $2 WHERE id = $1 AND user_id IS NULL RETURNING id`,
        [employeeId, accountId],
      );
      if (updated.length === 0) {
        throw new ConflictException('Employee account already linked');
      }
    });
  }

  private async hasEmployee(
    manager: EntityManager,
    userId: string,
  ): Promise<boolean> {
    const rows = await manager.query<{ id: string }[]>(
      `SELECT id FROM employees WHERE user_id = $1 LIMIT 1`,
      [userId],
    );
    return rows.length > 0;
  }
}
