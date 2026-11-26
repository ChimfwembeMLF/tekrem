import { paye, type PayeBand } from './paye';
import { calcPayslip, computeOvertime } from './payslip';
import { workdays } from './workdays';

const BANDS: PayeBand[] = [
  { upto: 5100, rate: 0 },
  { upto: 7100, rate: 20 },
  { upto: 9200, rate: 30 },
  { upto: null, rate: 37 },
];

describe('hr_workdays', () => {
  it('counts Monday to Friday as five', () => {
    expect(workdays('2026-01-05', '2026-01-09')).toBe(5);
  });
  it('excludes the weekend', () => {
    expect(workdays('2026-01-05', '2026-01-11')).toBe(5);
  });
  it('is zero for a single Saturday', () => {
    expect(workdays('2026-01-10', '2026-01-10')).toBe(0);
  });
  it('is zero when end precedes start', () => {
    expect(workdays('2026-01-09', '2026-01-05')).toBe(0);
  });
});

describe('hr_paye', () => {
  it('is zero within the tax-free band', () => {
    expect(paye(5000, BANDS)).toBe(0);
  });
  it('taxes only the slice above the threshold', () => {
    expect(paye(6000, BANDS)).toBe(180); // (6000-5100)*20%
  });
  it('spans multiple bands', () => {
    expect(paye(8000, BANDS)).toBe(670); // 400 + 270
  });
  it('applies the open-ended top band', () => {
    expect(paye(10000, BANDS)).toBe(1326); // 400 + 630 + 296
  });
});

describe('computeOvertime', () => {
  it('counts weekday hours beyond the threshold per week', () => {
    // Mon–Fri 2026-01-05..09, 10h/day = 50h; threshold 48 → 2h overtime.
    const sheets = ['05', '06', '07', '08', '09'].map((d) => ({
      workDate: `2026-01-${d}`,
      hours: 10,
    }));
    expect(computeOvertime(sheets, 48)).toEqual({
      overtimeHours: 2,
      restDayHours: 0,
    });
  });
  it('treats weekend hours as rest-day hours', () => {
    const sheets = [
      { workDate: '2026-01-10', hours: 6 }, // Saturday
      { workDate: '2026-01-11', hours: 3 }, // Sunday
    ];
    expect(computeOvertime(sheets, 48)).toEqual({
      overtimeHours: 0,
      restDayHours: 9,
    });
  });
});

describe('calcPayslip', () => {
  const settings = {
    overtimeAfterHours: 48,
    overtimeRate: 1.5,
    restDayRate: 2,
    napsaRate: 5,
    napsaCeiling: 28920.3,
    nhimaRate: 1,
    standardWeekHours: 40,
    payeBands: BANDS,
  };

  it('computes gross, statutory deductions and net for a basic salary', () => {
    const result = calcPayslip(
      {
        basicPay: 10000,
        allowance: 0,
        deductions: 0,
        overtimeHours: 0,
        restDayHours: 0,
      },
      settings,
    );
    expect(result.grossPay).toBe(10000);
    expect(result.paye).toBe(1326);
    expect(result.napsaEmployee).toBe(500);
    expect(result.nhimaEmployee).toBe(100);
    expect(result.netPay).toBe(8074);
  });

  it('caps NAPSA at the insurable ceiling', () => {
    const result = calcPayslip(
      {
        basicPay: 40000,
        allowance: 0,
        deductions: 0,
        overtimeHours: 0,
        restDayHours: 0,
      },
      settings,
    );
    expect(result.napsaEmployee).toBe(1446.02); // round(28920.30 * 5%)
  });

  it('throws when deductions exceed pay', () => {
    expect(() =>
      calcPayslip(
        {
          basicPay: 5000,
          allowance: 0,
          deductions: 99999,
          overtimeHours: 0,
          restDayHours: 0,
        },
        settings,
        'Jane',
      ),
    ).toThrow('Deductions exceed pay for Jane');
  });
});
