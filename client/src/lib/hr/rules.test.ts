import { describe, it, expect } from 'vitest';
import { WEEKLY_HOURS, DAY_HOURS, weeklySummary, weekStart, workdays, netPay } from './rules';
describe('HR operating rules', () => {
  it('uses the required 40-hour work week', () => { expect(WEEKLY_HOURS).toBe(40); expect(weeklySummary(32, 0).remaining).toBe(8); });
  it('counts weekday leave against five eight-hour workdays', () => { expect(DAY_HOURS).toBe(8); expect(weeklySummary(24, 2).remaining).toBe(0); });
  it('shows hours beyond weekly capacity without assigning overtime pay', () => { expect(weeklySummary(45, 0).extra).toBe(5); });
  it('starts weeks on Monday', () => { expect(weekStart('2026-10-25')).toBe('2026-10-19'); });
  it('excludes weekends from leave', () => { expect(workdays('2026-10-23', '2026-10-26')).toBe(2); });
  it('calculates payslip net from reviewed adjustments', () => { expect(netPay(5000, 200, 350)).toBe(4850); });
});
import { paye, napsa, nhima, overtimePay } from './rules';
describe('Zambia payslip', () => {
  it('no PAYE up to K5,100', () => expect(paye(5100)).toBe(0));
  it('PAYE on K10,000 across all bands', () => expect(paye(10000)).toBe(400 + 630 + 296));
  it('NAPSA 5% capped at K28,920.30', () => { expect(napsa(10000)).toBe(500); expect(napsa(50000)).toBe(1446.02); });
  it('NHIMA 1% of basic', () => expect(nhima(8000)).toBe(80));
  it('overtime 1.5x and rest day 2x of hourly rate', () => expect(overtimePay(10400, 2, 1)).toBe(300));
});
