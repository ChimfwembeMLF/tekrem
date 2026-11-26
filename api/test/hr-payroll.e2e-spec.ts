import * as request from 'supertest';

import { AppRole } from '../src/constants';
import { signedInAs } from './utils/auth';
import { createTestApp, truncateAll, type TestApp } from './utils/test-app';

/** US3 (T092): the HR and payroll workflow end to end, including the locks (SC-004). */
describe('hr + payroll (e2e)', () => {
  let t: TestApp;
  const http = () => request(t.app.getHttpServer());
  const as = (token: string) => ({ Authorization: `Bearer ${token}` });

  let admin1: string;
  let admin2: string;
  let staff: { id: string; token: string };

  // The Monday two weeks ago (a past weekday; date_trunc('week') of a Monday is that Monday).
  const past = new Date();
  past.setUTCDate(past.getUTCDate() - ((past.getUTCDay() + 6) % 7) - 14);
  const monday = past.toISOString().slice(0, 10);

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());
  beforeEach(async () => {
    await truncateAll(t.dataSource);
    admin1 = (await signedInAs(t.app, t.dataSource, [AppRole.SUPER_ADMIN]))
      .token;
    admin2 = (await signedInAs(t.app, t.dataSource, [AppRole.SUPER_ADMIN]))
      .token;
    const s = await signedInAs(t.app, t.dataSource, [AppRole.FINANCE_OFFICER]);
    staff = { id: s.id, token: s.token };
    // Re-create the payroll settings singleton (truncateAll cleared it) with an opening balance.
    await t.dataSource.query(
      `INSERT INTO payroll_settings (id, paye_bands, opening_bank_balance)
       VALUES (true, '[{"upto":5100,"rate":0},{"upto":7100,"rate":20},{"upto":9200,"rate":30},{"upto":null,"rate":37}]'::jsonb, 100000)
       ON CONFLICT (id) DO UPDATE SET opening_bank_balance = 100000`,
    );
  });

  async function onboardAndApproveWeek() {
    await http()
      .post('/api/v1/hr/employees/onboard')
      .set(as(admin1))
      .send({
        fullName: 'Joy',
        userId: staff.id,
        salary: 10000,
        annualLeaveDays: 20,
      })
      .expect(201);
    await http()
      .post('/api/v1/hr/timesheets')
      .set(as(staff.token))
      .send({ workDate: monday, hours: 8, description: 'Dev work' })
      .expect(201);
    await http()
      .post(`/api/v1/hr/weeks/${monday}/submit`)
      .set(as(staff.token))
      .expect(204);
    const [week] = await t.dataSource.query<{ id: string }[]>(
      `SELECT id FROM hr_weeks WHERE user_id = $1`,
      [staff.id],
    );
    await http()
      .post(`/api/v1/hr/weeks/${week.id}/review`)
      .set(as(admin1))
      .send({ decision: 'approved' })
      .expect(204);
  }

  it('locks a submitted week against further time logging', async () => {
    await http()
      .post('/api/v1/hr/employees/onboard')
      .set(as(admin1))
      .send({
        fullName: 'Joy',
        userId: staff.id,
        salary: 10000,
        annualLeaveDays: 20,
      })
      .expect(201);
    await http()
      .post('/api/v1/hr/timesheets')
      .set(as(staff.token))
      .send({ workDate: monday, hours: 8, description: 'Dev work' })
      .expect(201);
    await http()
      .post(`/api/v1/hr/weeks/${monday}/submit`)
      .set(as(staff.token))
      .expect(204);
    await http()
      .post('/api/v1/hr/timesheets')
      .set(as(staff.token))
      .send({ workDate: monday, hours: 1, description: 'More' })
      .expect(409);
  });

  it('runs the full payroll lifecycle with the approval and immutability locks', async () => {
    await onboardAndApproveWeek();

    const run = await http()
      .post('/api/v1/payroll/runs')
      .set(as(admin1))
      .send({ period: monday })
      .expect(201);
    const runId = run.body.id as string;

    const [item] = await t.dataSource.query<
      { id: string; basic_pay: string; approved_hours: string }[]
    >(
      `SELECT id, basic_pay, approved_hours FROM payroll_items WHERE run_id = $1`,
      [runId],
    );
    expect(Number(item.basic_pay)).toBe(10000);
    expect(Number(item.approved_hours)).toBe(8);

    await http()
      .patch(`/api/v1/payroll/runs/${runId}/items/${item.id}`)
      .set(as(admin1))
      .send({ allowance: 0, deductions: 0, note: 'Reviewed' })
      .expect(204);

    // The creating admin cannot approve their own run.
    await http()
      .post(`/api/v1/payroll/runs/${runId}/approve`)
      .set(as(admin1))
      .send({})
      .expect(409);
    // A different admin can.
    await http()
      .post(`/api/v1/payroll/runs/${runId}/approve`)
      .set(as(admin2))
      .send({})
      .expect(204);

    // Approved items are immutable.
    await http()
      .patch(`/api/v1/payroll/runs/${runId}/items/${item.id}`)
      .set(as(admin1))
      .send({ allowance: 100, deductions: 0, note: 'Nope' })
      .expect(409);

    // Time in an approved period is locked.
    await http()
      .delete(`/api/v1/hr/timesheets/${(await firstTimesheet()).id}`)
      .set(as(staff.token))
      .expect(409);

    await http()
      .post(`/api/v1/payroll/runs/${runId}/pay`)
      .set(as(admin2))
      .send({ paymentReference: 'BANK-PAY-1' })
      .expect(204);

    const ledger = await t.dataSource.query<{ kind: string }[]>(
      `SELECT kind FROM finance_ledger WHERE payroll_run_id = $1`,
      [runId],
    );
    expect(ledger.some((l) => l.kind === 'salary')).toBe(true);
    expect(ledger.some((l) => l.kind === 'statutory')).toBe(true);
  });

  it('requests and reviews leave, and scopes the overview by access', async () => {
    await http()
      .post('/api/v1/hr/employees/onboard')
      .set(as(admin1))
      .send({
        fullName: 'Joy',
        userId: staff.id,
        salary: 10000,
        annualLeaveDays: 20,
      })
      .expect(201);
    const start = new Date();
    start.setUTCDate(start.getUTCDate() + 7 - ((start.getUTCDay() + 6) % 7)); // next Monday
    const startDate = start.toISOString().slice(0, 10);
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 2);
    const endDate = end.toISOString().slice(0, 10);

    const leave = await http()
      .post('/api/v1/hr/leave-requests')
      .set(as(staff.token))
      .send({ leaveType: 'annual', startDate, endDate, reason: 'Trip' })
      .expect(201);
    await http()
      .post(`/api/v1/hr/leave-requests/${leave.body.id}/review`)
      .set(as(admin1))
      .send({ decision: 'approved' })
      .expect(204);

    const mine = await http()
      .get('/api/v1/hr/overview')
      .set(as(staff.token))
      .expect(200);
    expect(mine.body.admin).toBe(false);
    expect(mine.body.employees.length).toBe(1);
    expect(mine.body.leave.length).toBe(1);

    const adminView = await http()
      .get('/api/v1/hr/overview')
      .set(as(admin1))
      .expect(200);
    expect(adminView.body.admin).toBe(true);
    expect(adminView.body.employees.length).toBe(1);
  });

  async function firstTimesheet(): Promise<{ id: string }> {
    const [row] = await t.dataSource.query<{ id: string }[]>(
      `SELECT id FROM timesheets WHERE user_id = $1 LIMIT 1`,
      [staff.id],
    );
    return row;
  }
});
