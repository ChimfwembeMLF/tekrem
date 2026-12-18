import { EmploymentStatus, LeaveStatus } from '../../constants';
import { EmployeeEntity } from '../../modules/hr/entities/employee.entity';
import { TimesheetEntity } from '../../modules/hr/entities/timesheet.entity';
import { LeaveRequestEntity } from '../../modules/hr/entities/leave-request.entity';

import {
  SEED_EMAILS,
  type SeedContext,
  at,
  dateOnly,
  isEmpty,
  money,
  resolveUsers,
} from './helpers';

/** Seed HR employees (linked to seed users), timesheets and leave requests. */
export async function seedHr(ctx: SeedContext): Promise<void> {
  if (!(await isEmpty(ctx.ds, EmployeeEntity))) {
    ctx.log('Employees already present — skipped');
    return;
  }

  const { byEmail, adminId } = await resolveUsers(ctx.ds);
  const uid = (email: string): string | null => byEmail.get(email) ?? null;

  const employees = ctx.ds.getRepository(EmployeeEntity);
  const saved = await employees.save(
    employees.create([
      {
        userId: uid(SEED_EMAILS.admin),
        employeeNumber: 'EMP-001',
        fullName: 'Ada Admin',
        email: SEED_EMAILS.admin,
        department: 'Management',
        jobTitle: 'Managing Director',
        employmentStatus: EmploymentStatus.ACTIVE,
        hireDate: dateOnly(-800),
        salary: money(45000),
        annualLeaveDays: money(24),
      },
      {
        userId: uid(SEED_EMAILS.sales),
        employeeNumber: 'EMP-002',
        fullName: 'Sam Sales',
        email: SEED_EMAILS.sales,
        department: 'Sales',
        jobTitle: 'Sales Executive',
        employmentStatus: EmploymentStatus.ACTIVE,
        hireDate: dateOnly(-500),
        salary: money(18000),
        managerId: null,
        annualLeaveDays: money(20),
      },
      {
        userId: uid(SEED_EMAILS.finance),
        employeeNumber: 'EMP-003',
        fullName: 'Fiona Finance',
        email: SEED_EMAILS.finance,
        department: 'Finance',
        jobTitle: 'Finance Officer',
        employmentStatus: EmploymentStatus.ACTIVE,
        hireDate: dateOnly(-450),
        salary: money(20000),
        annualLeaveDays: money(20),
      },
      {
        userId: uid(SEED_EMAILS.creative),
        employeeNumber: 'EMP-004',
        fullName: 'Chipo Creative',
        email: SEED_EMAILS.creative,
        department: 'Creative',
        jobTitle: 'Creative Director',
        employmentStatus: EmploymentStatus.ACTIVE,
        hireDate: dateOnly(-600),
        salary: money(28000),
        annualLeaveDays: money(22),
      },
      {
        userId: uid(SEED_EMAILS.production),
        employeeNumber: 'EMP-005',
        fullName: 'Patrick Production',
        email: SEED_EMAILS.production,
        department: 'Production',
        jobTitle: 'Production Manager',
        employmentStatus: EmploymentStatus.ACTIVE,
        hireDate: dateOnly(-400),
        salary: money(24000),
        annualLeaveDays: money(20),
      },
      {
        userId: uid(SEED_EMAILS.inventory),
        employeeNumber: 'EMP-006',
        fullName: 'Ireen Inventory',
        email: SEED_EMAILS.inventory,
        department: 'Stores',
        jobTitle: 'Inventory Officer',
        employmentStatus: EmploymentStatus.ACTIVE,
        hireDate: dateOnly(-300),
        salary: money(12000),
        annualLeaveDays: money(18),
      },
      {
        userId: uid(SEED_EMAILS.operator),
        employeeNumber: 'EMP-007',
        fullName: 'Oscar Operator',
        email: SEED_EMAILS.operator,
        department: 'Production',
        jobTitle: 'Machine Operator',
        employmentStatus: EmploymentStatus.PROBATION,
        hireDate: dateOnly(-60),
        salary: money(9000),
        annualLeaveDays: money(15),
      },
    ]),
  );

  // Give the two production managers a reporting line to the MD.
  const md = saved.find((e) => e.employeeNumber === 'EMP-001')!;
  await employees.update(
    saved.filter((e) => e.employeeNumber !== 'EMP-001').map((e) => e.id),
    { managerId: md.id },
  );
  ctx.log(`Seeded ${saved.length} employees`);

  const empByEmail = new Map(saved.map((e) => [e.email ?? '', e]));
  const creative = empByEmail.get(SEED_EMAILS.creative)!;
  const sales = empByEmail.get(SEED_EMAILS.sales)!;

  const timesheets = ctx.ds.getRepository(TimesheetEntity);
  await timesheets.save(
    timesheets.create([
      {
        employeeId: creative.id,
        userId: creative.userId,
        workDate: dateOnly(-2),
        hours: money(8),
        description: 'Portal UI design',
        approved: true,
        billable: true,
        approvedBy: adminId,
        approvedAt: at(-1),
      },
      {
        employeeId: creative.id,
        userId: creative.userId,
        workDate: dateOnly(-1),
        hours: money(7.5),
        description: 'Design reviews',
        approved: false,
        billable: true,
      },
      {
        employeeId: sales.id,
        userId: sales.userId,
        workDate: dateOnly(-1),
        hours: money(6),
        description: 'Client meetings',
        approved: false,
        billable: false,
      },
    ]),
  );

  const leave = ctx.ds.getRepository(LeaveRequestEntity);
  await leave.save(
    leave.create([
      {
        employeeId: sales.id,
        userId: sales.userId,
        leaveType: 'annual',
        startDate: dateOnly(14),
        endDate: dateOnly(18),
        days: money(5),
        reason: 'Family holiday',
        status: LeaveStatus.PENDING,
      },
      {
        employeeId: creative.id,
        userId: creative.userId,
        leaveType: 'sick',
        startDate: dateOnly(-10),
        endDate: dateOnly(-9),
        days: money(2),
        reason: 'Flu',
        status: LeaveStatus.APPROVED,
        decidedBy: adminId,
        decidedAt: at(-11),
      },
    ]),
  );

  ctx.log('Seeded timesheets and leave requests');
}
