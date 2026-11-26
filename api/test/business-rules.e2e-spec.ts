import * as request from 'supertest';

import { AppRole } from '../src/constants';
import { insertRow } from './fixtures/factories';
import { createUser, signedInAs } from './utils/auth';
import { createTestApp, truncateAll, type TestApp } from './utils/test-app';

/** US3 (T092): the resource-write business rules, exercised end to end against the database. */
describe('business rules (e2e)', () => {
  let t: TestApp;
  let admin: string;
  const http = () => request(t.app.getHttpServer());
  const as = (token: string) => ({ Authorization: `Bearer ${token}` });
  const qty = async (id: string) => {
    const [row] = await t.dataSource.query<{ quantity: string }[]>(
      'SELECT quantity FROM inventory_items WHERE id = $1',
      [id],
    );
    return Number(row.quantity);
  };

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());
  beforeEach(async () => {
    await truncateAll(t.dataSource);
    admin = (await signedInAs(t.app, t.dataSource, [AppRole.SUPER_ADMIN]))
      .token;
  });

  it('recalc_invoice_totals: items drive subtotal, tax and total', async () => {
    const inv = await http()
      .post('/api/v1/invoices')
      .set(as(admin))
      .send({ invoiceNumber: 'INV-1', taxRate: 16, discount: 0 })
      .expect(201);
    await http()
      .post('/api/v1/invoice-items')
      .set(as(admin))
      .send({
        invoiceId: inv.body.id,
        description: 'Work',
        quantity: 2,
        unitPrice: 100,
        lineTotal: 200,
      })
      .expect(201);
    const after = await http()
      .get(`/api/v1/invoices/${inv.body.id}`)
      .set(as(admin))
      .expect(200);
    expect(Number(after.body.subtotal)).toBe(200);
    expect(Number(after.body.taxAmount)).toBe(32);
    expect(Number(after.body.total)).toBe(232);
  });

  it('reconcile_invoice_payments: payment updates amountPaid and status', async () => {
    const inv = await http()
      .post('/api/v1/invoices')
      .set(as(admin))
      .send({ invoiceNumber: 'INV-2', status: 'sent', total: 232, taxRate: 16 })
      .expect(201);
    await http()
      .post('/api/v1/invoice-items')
      .set(as(admin))
      .send({
        invoiceId: inv.body.id,
        description: 'Work',
        quantity: 2,
        unitPrice: 100,
        lineTotal: 200,
      })
      .expect(201);
    // partial
    await http()
      .post('/api/v1/payments')
      .set(as(admin))
      .send({ invoiceId: inv.body.id, amount: 100 })
      .expect(201);
    let got = await http()
      .get(`/api/v1/invoices/${inv.body.id}`)
      .set(as(admin))
      .expect(200);
    expect(got.body.status).toBe('partial');
    expect(Number(got.body.amountPaid)).toBe(100);
    // paid
    await http()
      .post('/api/v1/payments')
      .set(as(admin))
      .send({ invoiceId: inv.body.id, amount: 132 })
      .expect(201);
    got = await http()
      .get(`/api/v1/invoices/${inv.body.id}`)
      .set(as(admin))
      .expect(200);
    expect(got.body.status).toBe('paid');
    expect(Number(got.body.amountPaid)).toBe(232);
  });

  it('apply_stock_movement: signed deltas on create, update and delete', async () => {
    const item = await http()
      .post('/api/v1/inventory-items')
      .set(as(admin))
      .send({ sku: 'SKU-1', name: 'Paper', quantity: 0 })
      .expect(201);
    const id = item.body.id as string;

    const inMove = await http()
      .post('/api/v1/stock-movements')
      .set(as(admin))
      .send({ inventoryItemId: id, movementType: 'in', quantity: 10 })
      .expect(201);
    expect(await qty(id)).toBe(10);

    const outMove = await http()
      .post('/api/v1/stock-movements')
      .set(as(admin))
      .send({ inventoryItemId: id, movementType: 'out', quantity: 4 })
      .expect(201);
    expect(await qty(id)).toBe(6);

    await http()
      .delete(`/api/v1/stock-movements/${outMove.body.id}`)
      .set(as(admin))
      .expect(204);
    expect(await qty(id)).toBe(10);

    await http()
      .delete(`/api/v1/stock-movements/${inMove.body.id}`)
      .set(as(admin))
      .expect(204);
    expect(await qty(id)).toBe(0);
  });

  it('two users adjusting stock stay consistent (20 parallel movements)', async () => {
    const item = await http()
      .post('/api/v1/inventory-items')
      .set(as(admin))
      .send({ sku: 'SKU-C', name: 'Ink', quantity: 0 })
      .expect(201);
    const id = item.body.id as string;
    // Bind one listening server so concurrent supertest calls don't each re-listen.
    const server = t.app.getHttpServer();
    await new Promise<void>((resolve) => server.listen(0, resolve));
    try {
      await Promise.all(
        Array.from({ length: 20 }).map(() =>
          request(server)
            .post('/api/v1/stock-movements')
            .set(as(admin))
            .send({ inventoryItemId: id, movementType: 'in', quantity: 1 })
            .expect(201),
        ),
      );
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    expect(await qty(id)).toBe(20);
  });

  it('trg_po_received + recalc_po_total: receiving posts stock receipts', async () => {
    const item = await http()
      .post('/api/v1/inventory-items')
      .set(as(admin))
      .send({ sku: 'SKU-2', name: 'Board', quantity: 0 })
      .expect(201);
    const po = await http()
      .post('/api/v1/purchase-orders')
      .set(as(admin))
      .send({ poNumber: 'PO-1' })
      .expect(201);
    await http()
      .post('/api/v1/purchase-order-items')
      .set(as(admin))
      .send({
        purchaseOrderId: po.body.id,
        inventoryItemId: item.body.id,
        description: 'Board',
        quantity: 5,
        unitCost: 10,
        lineTotal: 50,
      })
      .expect(201);
    const poAfter = await http()
      .get(`/api/v1/purchase-orders/${po.body.id}`)
      .set(as(admin))
      .expect(200);
    expect(Number(poAfter.body.total)).toBe(50);

    await http()
      .patch(`/api/v1/purchase-orders/${po.body.id}`)
      .set(as(admin))
      .send({ status: 'received' })
      .expect(200);
    expect(await qty(item.body.id)).toBe(5);
    const [mv] = await t.dataSource.query(
      `SELECT movement_type, quantity, reference FROM stock_movements WHERE inventory_item_id = $1`,
      [item.body.id],
    );
    expect(mv.movement_type).toBe('in');
    expect(Number(mv.quantity)).toBe(5);
  });

  it('trg_ticket_sla: deadline from priority, resolvedAt on resolve', async () => {
    const ticket = await http()
      .post('/api/v1/support-tickets')
      .set(as(admin))
      .send({ ticketNumber: 'TKT-1', subject: 'Down', priority: 'urgent' })
      .expect(201);
    expect(ticket.body.slaDueAt).toBeTruthy();
    const hours =
      (new Date(ticket.body.slaDueAt).getTime() - Date.now()) / 3600_000;
    expect(hours).toBeGreaterThan(3.5);
    expect(hours).toBeLessThan(4.5);

    const resolved = await http()
      .patch(`/api/v1/support-tickets/${ticket.body.id}`)
      .set(as(admin))
      .send({ status: 'resolved' })
      .expect(200);
    expect(resolved.body.resolvedAt).toBeTruthy();
  });

  it('trg_notify_project_status: a status change notifies the manager and roles', async () => {
    const manager = await createUser(t.dataSource, {
      roles: [AppRole.SALES_EXECUTIVE],
    });
    const project = await http()
      .post('/api/v1/projects')
      .set(as(admin))
      .send({
        code: 'PRJ-1',
        name: 'Site',
        managerId: manager.id,
        status: 'planning',
      })
      .expect(201);
    await http()
      .patch(`/api/v1/projects/${project.body.id}`)
      .set(as(admin))
      .send({ status: 'in_progress' })
      .expect(200);
    const notes = await t.dataSource.query<{ title: string }[]>(
      `SELECT title FROM notifications WHERE user_id = $1`,
      [manager.id],
    );
    expect(notes.length).toBeGreaterThanOrEqual(1);
    expect(notes.some((n) => n.title.includes('PRJ-1'))).toBe(true);
  });

  it('finance_remit: a due ledger entry can be settled once', async () => {
    const entry = await insertRow(t.dataSource, 'finance_ledger', {
      kind: 'statutory',
      status: 'due',
      amount: -100,
      description: 'PAYE to ZRA',
    });
    await http()
      .post('/api/v1/finance/remittances')
      .set(as(admin))
      .send({ entryId: entry.id, reference: 'BANK-123' })
      .expect(204);
    const [after] = await t.dataSource.query<
      { status: string; reference: string }[]
    >(`SELECT status, reference FROM finance_ledger WHERE id = $1`, [entry.id]);
    expect(after.status).toBe('posted');
    expect(after.reference).toBe('BANK-123');
    // settling again is a conflict
    await http()
      .post('/api/v1/finance/remittances')
      .set(as(admin))
      .send({ entryId: entry.id, reference: 'BANK-123' })
      .expect(409);
  });
});
