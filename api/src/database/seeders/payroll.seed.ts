import { SalaryBandEntity } from '../../modules/payroll/entities/salary-band.entity';
import { PayrollSettingsEntity } from '../../modules/payroll/entities/payroll-settings.entity';
import { PayrollRunEntity } from '../../modules/payroll/entities/payroll-run.entity';
import { PayrollItemEntity } from '../../modules/payroll/entities/payroll-item.entity';

import {
  type SeedContext,
  allEmployees,
  dateOnly,
  isEmpty,
  money,
  resolveUsers,
} from './helpers';

/** The current month as a `date` value (first of the month), matching PayrollRunsService. */
function currentPeriod(): string {
  return `${new Date().toISOString().slice(0, 7)}-01`;
}

/** Seed salary bands, the singleton payroll settings and a draft payroll run with items. */
export async function seedPayroll(ctx: SeedContext): Promise<void> {
  const { adminId } = await resolveUsers(ctx.ds);

  const bands = ctx.ds.getRepository(SalaryBandEntity);
  if (await isEmpty(ctx.ds, SalaryBandEntity)) {
    await bands.save(
      bands.create([
        {
          grade: 'A',
          name: 'Executive',
          minSalary: money(35000),
          maxSalary: money(60000),
        },
        {
          grade: 'B',
          name: 'Management',
          minSalary: money(22000),
          maxSalary: money(35000),
        },
        {
          grade: 'C',
          name: 'Senior',
          minSalary: money(15000),
          maxSalary: money(22000),
        },
        {
          grade: 'D',
          name: 'Officer',
          minSalary: money(9000),
          maxSalary: money(15000),
        },
        {
          grade: 'E',
          name: 'Entry',
          minSalary: money(5000),
          maxSalary: money(9000),
        },
      ]),
    );
    ctx.log('Seeded 5 salary bands');
  } else {
    ctx.log('Salary bands already present — skipped');
  }

  const settings = ctx.ds.getRepository(PayrollSettingsEntity);
  if ((await settings.count()) === 0) {
    await settings.save(
      settings.create({
        id: true,
        overtimeAfterHours: money(40),
        overtimeRate: money(1.5),
        restDayRate: money(2),
        bankAccountName: 'Tekrem Innovation Solutions Ltd',
        openingBankBalance: money(250000),
        openingBalanceDate: dateOnly(-60),
        napsaRate: money(5),
        napsaCeiling: money(1221.8),
        nhimaRate: money(1),
        standardWeekHours: money(40),
        updatedBy: adminId,
      }),
    );
    ctx.log('Seeded payroll settings');
  } else {
    ctx.log('Payroll settings already present — skipped');
  }

  if (!(await isEmpty(ctx.ds, PayrollRunEntity))) {
    ctx.log('Payroll runs already present — skipped');
    return;
  }

  const employees = await allEmployees(ctx.ds);
  const runs = ctx.ds.getRepository(PayrollRunEntity);
  const run = await runs.save(
    runs.create({
      period: currentPeriod(),
      status: 'draft',
      createdBy: adminId,
    }),
  );

  const items = ctx.ds.getRepository(PayrollItemEntity);
  await items.save(
    employees.slice(0, 5).map((e) => {
      const basic = Number(e.salary ?? 0);
      const allowance = Math.round(basic * 0.1);
      const gross = basic + allowance;
      const paye = Math.round(Math.max(0, gross - 5100) * 0.25);
      const napsaEmp = Math.min(Math.round(gross * 0.05), 1221);
      const nhimaEmp = Math.round(gross * 0.01);
      const net = gross - paye - napsaEmp - nhimaEmp;
      return items.create({
        runId: run.id,
        employeeId: e.id,
        userId: e.userId,
        employeeName: e.fullName,
        basicPay: money(basic),
        allowance: money(allowance),
        deductions: money(0),
        approvedHours: money(160),
        overtimeHours: money(0),
        restDayHours: money(0),
        overtimePay: money(0),
        grossPay: money(gross),
        paye: money(paye),
        napsaEmployee: money(napsaEmp),
        napsaEmployer: money(napsaEmp),
        nhimaEmployee: money(nhimaEmp),
        nhimaEmployer: money(nhimaEmp),
        netPay: money(net),
      });
    }),
  );

  ctx.log(
    `Seeded a draft payroll run with ${Math.min(employees.length, 5)} items`,
  );
}
