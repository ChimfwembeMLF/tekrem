export const WEEKLY_HOURS = 40;
export const DAY_HOURS = WEEKLY_HOURS / 5;
export function dateKey(date: Date) { return date.toISOString().slice(0, 10); }
export function weekStart(value: string) {
  const d = new Date(`${value}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return dateKey(d);
}
export function shiftDate(value: string, days: number) {
  const d = new Date(`${value}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return dateKey(d);
}
export function workdays(start: string, end: string, holidays?: Set<string>) {
  let count = 0;
  for (let d = start; d <= end; d = shiftDate(d, 1)) {
    const day = new Date(`${d}T12:00:00Z`).getUTCDay();
    if (day !== 0 && day !== 6 && !holidays?.has(d)) count++;
  }
  return count;
}
export function weeklySummary(worked: number, leaveDays: number) {
  const leave = leaveDays * DAY_HOURS;
  return { worked, leave, remaining: Math.max(0, WEEKLY_HOURS - worked - leave), extra: Math.max(0, worked + leave - WEEKLY_HOURS) };
}
export function netPay(basic: number, allowance: number, deductions: number) { return Math.round((basic + allowance - deductions) * 100) / 100; }export type PayeBand = { upto: number | null; rate: number };
export const ZAMBIA_PAYE: PayeBand[] = [{ upto: 5100, rate: 0 }, { upto: 7100, rate: 20 }, { upto: 9200, rate: 30 }, { upto: null, rate: 37 }];
/** Mirrors the database payslip calculation (hr_paye / hr_calc_payslip). */
export function paye(taxable: number, bands: PayeBand[] = ZAMBIA_PAYE) {
  let lower = 0, tax = 0;
  for (const b of bands) {
    if (taxable > lower) tax += (Math.min(taxable, b.upto ?? taxable) - lower) * b.rate / 100;
    if (b.upto == null || taxable <= b.upto) break;
    lower = b.upto;
  }
  return Math.round(tax * 100) / 100;
}
export function napsa(gross: number, ceiling = 28920.30, rate = 5) { return Math.round(Math.min(gross, ceiling) * rate) / 100; }
export function nhima(basic: number, rate = 1) { return Math.round(basic * rate) / 100; }
export function overtimePay(basic: number, weekdayOt: number, restHours: number, otRate = 1.5, restRate = 2, weekHours = 40) {
  const hourly = basic * 12 / (52 * weekHours);
  return Math.round(hourly * (weekdayOt * otRate + restHours * restRate) * 100) / 100;
}
