import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';

import type { AccessContext } from '../../common/access';
import type { WriteContext } from '../../common/crud';
import { NotificationsService } from '../notifications/notifications.service';
import {
  calcPayslip,
  computeOvertime,
  type TimesheetLine,
} from './calc/payslip';
import { PayrollSettingsService } from './payroll-settings.service';

interface AdjustInput {
  allowance: number;
  deductions: number;
  note: string;
}

@Injectable()
export class PayrollRunsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly settings: PayrollSettingsService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Runs `work` in a transaction, flushing notification deliveries after commit. */
  private async inWrite<T>(
    access: AccessContext,
    work: (write: WriteContext) => Promise<T>,
  ): Promise<T> {
    const callbacks: (() => void | Promise<void>)[] = [];
    const result = await this.dataSource.transaction((manager) =>
      work({ manager, access, afterCommit: (cb) => callbacks.push(cb) }),
    );
    for (const cb of callbacks) {
      await cb();
    }
    return result;
  }

  // ----- reads (resources.md: admin, or a user with their own paid item) -----

  listRuns(access: AccessContext) {
    if (access.isAdmin) {
      return this.dataSource.query(
        `SELECT * FROM payroll_runs ORDER BY period DESC`,
      );
    }
    return this.dataSource.query(
      `SELECT r.* FROM payroll_runs r
        WHERE r.status = 'paid'
          AND EXISTS (SELECT 1 FROM payroll_items i WHERE i.run_id = r.id AND i.user_id = $1)
        ORDER BY r.period DESC`,
      [access.userId],
    );
  }

  listItems(access: AccessContext) {
    if (access.isAdmin) {
      return this.dataSource.query(`SELECT * FROM payroll_items`);
    }
    return this.dataSource.query(
      `SELECT i.* FROM payroll_items i JOIN payroll_runs r ON r.id = i.run_id
        WHERE i.user_id = $1 AND r.status = 'paid'`,
      [access.userId],
    );
  }

  // ----- hr_action('payroll_create') -----

  async createRun(
    access: AccessContext,
    periodInput: string,
  ): Promise<{ id: string }> {
    const period = `${periodInput.slice(0, 7)}-01`;
    return this.dataSource.transaction(async (manager) => {
      const unapproved = await manager.query<{ ok: boolean }[]>(
        `SELECT EXISTS (
           SELECT 1 FROM timesheets t JOIN employees e ON e.user_id = t.user_id
            WHERE t.work_date >= $1 AND t.work_date < $1::date + interval '1 month'
              AND NOT t.approved AND e.employment_status IN ('active', 'probation')) AS ok`,
        [period],
      );
      if (unapproved[0]?.ok) {
        throw new ConflictException(
          'Approve logged hours for this month before payroll',
        );
      }
      const badSalary = await manager.query<{ ok: boolean }[]>(
        `SELECT EXISTS (
           SELECT 1 FROM employees
            WHERE employment_status IN ('active', 'probation')
              AND (salary IS NULL OR salary < 0)) AS ok`,
      );
      if (badSalary[0]?.ok) {
        throw new ConflictException('Set employee salaries first');
      }
      const existing = await manager.query<{ id: string }[]>(
        `SELECT id FROM payroll_runs WHERE period = $1`,
        [period],
      );
      if (existing.length > 0) {
        throw new ConflictException('Payroll already exists for this period');
      }
      const employees = await manager.query<
        {
          id: string;
          user_id: string | null;
          full_name: string;
          salary: string;
        }[]
      >(
        `SELECT id, user_id, full_name, salary FROM employees
          WHERE employment_status IN ('active', 'probation')`,
      );
      if (employees.length === 0) {
        throw new ConflictException('Onboard employees before payroll');
      }
      const [run] = await manager.query<{ id: string }[]>(
        `INSERT INTO payroll_runs (period, created_by) VALUES ($1, $2) RETURNING id`,
        [period, access.userId],
      );
      const settings = PayrollSettingsService.toCalc(
        await this.settings.get(manager),
      );
      for (const employee of employees) {
        const sheets = await this.approvedSheets(
          manager,
          employee.user_id,
          period,
        );
        const approvedHours = sheets.reduce((s, line) => s + line.hours, 0);
        const { overtimeHours, restDayHours } = computeOvertime(
          sheets,
          settings.overtimeAfterHours,
        );
        const pay = calcPayslip(
          {
            basicPay: Number(employee.salary),
            allowance: 0,
            deductions: 0,
            overtimeHours,
            restDayHours,
          },
          settings,
          employee.full_name,
        );
        await this.insertItem(
          manager,
          run.id,
          employee,
          approvedHours,
          overtimeHours,
          restDayHours,
          0,
          0,
          pay,
        );
      }
      return { id: run.id };
    });
  }

  // ----- hr_action('payroll_adjust') -----

  async adjustItem(
    access: AccessContext,
    runId: string,
    itemId: string,
    input: AdjustInput,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const [item] = await manager.query<
        {
          id: string;
          run_id: string;
          basic_pay: string;
          overtime_hours: string;
          rest_day_hours: string;
          employee_name: string;
        }[]
      >(`SELECT * FROM payroll_items WHERE id = $1`, [itemId]);
      if (!item || item.run_id !== runId) {
        throw new NotFoundException('Payroll item not found');
      }
      const [run] = await manager.query<{ status: string }[]>(
        `SELECT status FROM payroll_runs WHERE id = $1 FOR UPDATE`,
        [runId],
      );
      if (!run || run.status !== 'draft') {
        throw new ConflictException('Only draft payroll can be adjusted');
      }
      const basicPay = Number(item.basic_pay);
      if (
        input.allowance < 0 ||
        input.deductions < 0 ||
        input.deductions > basicPay + input.allowance ||
        !input.note?.trim()
      ) {
        throw new BadRequestException('Check adjustments and provide a reason');
      }
      const settings = PayrollSettingsService.toCalc(
        await this.settings.get(manager),
      );
      const pay = calcPayslip(
        {
          basicPay,
          allowance: input.allowance,
          deductions: input.deductions,
          overtimeHours: Number(item.overtime_hours),
          restDayHours: Number(item.rest_day_hours),
        },
        settings,
        item.employee_name,
      );
      await manager.query(
        `UPDATE payroll_items SET
           allowance = $2, deductions = $3, adjustment_note = $4,
           overtime_pay = $5, gross_pay = $6, paye = $7,
           napsa_employee = $8, napsa_employer = $8,
           nhima_employee = $9, nhima_employer = $9, net_pay = $10
         WHERE id = $1`,
        [
          itemId,
          input.allowance,
          input.deductions,
          input.note,
          pay.overtimePay,
          pay.grossPay,
          pay.paye,
          pay.napsaEmployee,
          pay.nhimaEmployee,
          pay.netPay,
        ],
      );
    });
  }

  // ----- hr_action('payroll_approve') + hr_validate_payroll_transition -----

  async approveRun(access: AccessContext, runId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const [run] = await manager.query<
        { id: string; status: string; created_by: string; period: string }[]
      >(
        `SELECT id, status, created_by, period FROM payroll_runs WHERE id = $1 FOR UPDATE`,
        [runId],
      );
      if (!run || run.status !== 'draft' || run.created_by === access.userId) {
        throw new ConflictException(
          'A different HR administrator must approve draft payroll',
        );
      }
      const unadjusted = await manager.query<{ ok: boolean }[]>(
        `SELECT EXISTS (SELECT 1 FROM payroll_items WHERE run_id = $1 AND adjustment_note IS NULL) AS ok`,
        [runId],
      );
      if (unadjusted[0]?.ok) {
        throw new ConflictException(
          'Review pay and record a deduction breakdown for every employee before approval',
        );
      }
      const unapproved = await manager.query<{ ok: boolean }[]>(
        `SELECT EXISTS (
           SELECT 1 FROM timesheets t JOIN payroll_items i ON i.user_id = t.user_id AND i.run_id = $1
            WHERE t.work_date >= $2 AND t.work_date < $2::date + interval '1 month' AND NOT t.approved) AS ok`,
        [runId, run.period],
      );
      if (unapproved[0]?.ok) {
        throw new ConflictException(
          'Approve all month hours before approving payroll',
        );
      }
      await manager.query(
        `UPDATE payroll_items i SET approved_hours = COALESCE(
           (SELECT sum(t.hours) FROM timesheets t
             WHERE t.user_id = i.user_id AND t.approved
               AND t.work_date >= $2 AND t.work_date < $2::date + interval '1 month'), 0)
         WHERE i.run_id = $1`,
        [runId, run.period],
      );
      await manager.query(
        `UPDATE payroll_runs SET status = 'approved', approved_by = $2, approved_at = now()
          WHERE id = $1`,
        [runId, access.userId],
      );
    });
  }

  // ----- hr_action('payroll_pay') + trg_payroll_post_ledger -----

  async payRun(
    access: AccessContext,
    runId: string,
    reference: string,
  ): Promise<void> {
    await this.inWrite(access, async (write) => {
      const { manager } = write;
      const [run] = await manager.query<
        { id: string; status: string; period: string }[]
      >(
        `SELECT id, status, period::text AS period FROM payroll_runs WHERE id = $1 FOR UPDATE`,
        [runId],
      );
      if (!run || run.status !== 'approved' || !reference?.trim()) {
        throw new ConflictException(
          'Approved payroll and payment reference required',
        );
      }
      const settings = await this.settings.get(manager);
      if (settings.openingBankBalance == null) {
        throw new ConflictException(
          'Enter the company opening bank balance in Payroll setup first',
        );
      }
      await manager.query(
        `UPDATE payroll_runs SET status = 'paid', paid_at = now(), payment_reference = $2
          WHERE id = $1`,
        [runId, reference],
      );
      const [{ label }] = await manager.query<{ label: string }[]>(
        `SELECT to_char($1::date, 'Mon YYYY') AS label`,
        [run.period],
      );
      const items = await manager.query<
        {
          employee_id: string;
          employee_name: string;
          net_pay: string;
          user_id: string | null;
        }[]
      >(
        `SELECT employee_id, employee_name, net_pay, user_id FROM payroll_items WHERE run_id = $1`,
        [runId],
      );
      for (const item of items) {
        await manager.query(
          `INSERT INTO finance_ledger
             (entry_date, description, amount, kind, payroll_run_id, employee_id, reference, created_by, posted_at)
           VALUES (current_date, $1, $2, 'salary', $3, $4, $5, $6, now())`,
          [
            `Net salary · ${item.employee_name} · ${label}`,
            -Number(item.net_pay),
            runId,
            item.employee_id,
            reference,
            access.userId,
          ],
        );
      }
      const [sums] = await manager.query<
        { paye: string; napsa: string; nhima: string }[]
      >(
        `SELECT COALESCE(sum(paye),0) AS paye,
                COALESCE(sum(napsa_employee + napsa_employer),0) AS napsa,
                COALESCE(sum(nhima_employee + nhima_employer),0) AS nhima
           FROM payroll_items WHERE run_id = $1`,
        [runId],
      );
      const statutory: [string, number][] = [
        [`PAYE to ZRA · ${label}`, Number(sums.paye)],
        [`NAPSA (employee + company) · ${label}`, Number(sums.napsa)],
        [`NHIMA (employee + company) · ${label}`, Number(sums.nhima)],
      ];
      for (const [description, amount] of statutory) {
        if (amount > 0) {
          await manager.query(
            `INSERT INTO finance_ledger
               (entry_date, description, amount, kind, status, payroll_run_id, created_by)
             VALUES (current_date, $1, $2, 'statutory', 'due', $3, $4)`,
            [description, -amount, runId, access.userId],
          );
        }
      }
      await this.notifications.notifyUsers(
        write,
        items.map((item) => item.user_id),
        {
          title: 'Payslip available',
          body: run.period,
          link: '/app/hr',
          category: 'hr',
          email: true,
        },
      );
    });
  }

  // ----- helpers -----

  private async approvedSheets(
    manager: EntityManager,
    userId: string | null,
    period: string,
  ): Promise<TimesheetLine[]> {
    if (!userId) {
      return [];
    }
    const rows = await manager.query<{ work_date: string; hours: string }[]>(
      `SELECT work_date::text AS work_date, hours FROM timesheets
        WHERE user_id = $1 AND approved
          AND work_date >= $2 AND work_date < $2::date + interval '1 month'`,
      [userId, period],
    );
    return rows.map((r) => ({ workDate: r.work_date, hours: Number(r.hours) }));
  }

  private insertItem(
    manager: EntityManager,
    runId: string,
    employee: {
      id: string;
      user_id: string | null;
      full_name: string;
      salary: string;
    },
    approvedHours: number,
    overtimeHours: number,
    restDayHours: number,
    allowance: number,
    deductions: number,
    pay: ReturnType<typeof calcPayslip>,
  ): Promise<unknown> {
    return manager.query(
      `INSERT INTO payroll_items
         (run_id, employee_id, user_id, employee_name, basic_pay, allowance, deductions,
          approved_hours, overtime_hours, rest_day_hours, overtime_pay, gross_pay, paye,
          napsa_employee, napsa_employer, nhima_employee, nhima_employer, net_pay)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$14,$15,$15,$16)`,
      [
        runId,
        employee.id,
        employee.user_id,
        employee.full_name,
        Number(employee.salary),
        allowance,
        deductions,
        approvedHours,
        overtimeHours,
        restDayHours,
        pay.overtimePay,
        pay.grossPay,
        pay.paye,
        pay.napsaEmployee,
        pay.nhimaEmployee,
        pay.netPay,
      ],
    );
  }
}
