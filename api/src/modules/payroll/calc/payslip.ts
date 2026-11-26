import { paye, round2, type PayeBand } from './paye';

/** Payroll calculation settings (payroll_settings, the fields the payslip uses). */
export interface PayrollCalcSettings {
  overtimeAfterHours: number;
  overtimeRate: number;
  restDayRate: number;
  napsaRate: number;
  napsaCeiling: number;
  nhimaRate: number;
  standardWeekHours: number;
  payeBands: PayeBand[];
}

/** An approved timesheet line in the pay period. */
export interface TimesheetLine {
  workDate: string;
  hours: number;
}

export interface PayslipInput {
  basicPay: number;
  allowance: number;
  deductions: number;
  overtimeHours: number;
  restDayHours: number;
}

export interface PayslipResult {
  overtimePay: number;
  grossPay: number;
  paye: number;
  napsaEmployee: number;
  napsaEmployer: number;
  nhimaEmployee: number;
  nhimaEmployer: number;
  netPay: number;
}

/** The Monday (ISO week start) of a date, as an ISO date string. */
function weekStart(dateIso: string): string {
  const d = new Date(`${dateIso}T00:00:00Z`);
  const iso = (d.getUTCDay() + 6) % 7; // Mon=0 … Sun=6
  d.setUTCDate(d.getUTCDate() - iso);
  return d.toISOString().slice(0, 10);
}

/**
 * Ports the overtime half of `hr_calc_payslip`: weekday hours beyond `overtimeAfterHours` in
 * any ISO week are overtime; weekend hours are rest-day hours.
 */
export function computeOvertime(
  timesheets: TimesheetLine[],
  overtimeAfterHours: number,
): { overtimeHours: number; restDayHours: number } {
  const weekdayByWeek = new Map<string, number>();
  let restDayHours = 0;
  for (const line of timesheets) {
    const day = new Date(`${line.workDate}T00:00:00Z`).getUTCDay(); // 0 Sun … 6 Sat
    const isWeekend = day === 0 || day === 6;
    if (isWeekend) {
      restDayHours += line.hours;
    } else {
      const key = weekStart(line.workDate);
      weekdayByWeek.set(key, (weekdayByWeek.get(key) ?? 0) + line.hours);
    }
  }
  let overtimeHours = 0;
  for (const weekHours of weekdayByWeek.values()) {
    overtimeHours += Math.max(0, weekHours - overtimeAfterHours);
  }
  return { overtimeHours, restDayHours };
}

/**
 * Ports the money half of `hr_calc_payslip`: overtime pay, gross, PAYE, NAPSA, NHIMA and net.
 * Throws when deductions push net pay below zero (matching the SQL guard).
 */
export function calcPayslip(
  input: PayslipInput,
  settings: PayrollCalcSettings,
  employeeName = 'employee',
): PayslipResult {
  const hourly = (input.basicPay * 12) / (52 * settings.standardWeekHours);
  const overtimePay = round2(
    hourly *
      (input.overtimeHours * settings.overtimeRate +
        input.restDayHours * settings.restDayRate),
  );
  const grossPay = input.basicPay + input.allowance + overtimePay;
  const payeAmount = paye(grossPay, settings.payeBands);
  const insurable = Math.min(grossPay, settings.napsaCeiling);
  const napsaEmployee = round2((insurable * settings.napsaRate) / 100);
  const nhimaEmployee = round2((input.basicPay * settings.nhimaRate) / 100);
  const netPay =
    grossPay - payeAmount - napsaEmployee - nhimaEmployee - input.deductions;
  if (netPay < 0) {
    throw new Error(`Deductions exceed pay for ${employeeName}`);
  }
  return {
    overtimePay,
    grossPay,
    paye: payeAmount,
    napsaEmployee,
    napsaEmployer: napsaEmployee,
    nhimaEmployee,
    nhimaEmployer: nhimaEmployee,
    netPay,
  };
}
