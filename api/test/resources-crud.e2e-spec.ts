import * as request from 'supertest';

import { AppRole } from '../src/constants';
import { createPayload, insertRow } from './fixtures/factories';
import { signedInAs } from './utils/auth';
import { createTestApp, truncateAll, type TestApp } from './utils/test-app';

/**
 * US2 (T056): the create → get → list → update → archive → restore → delete round trip for
 * every writable resource, plus a 400 on an invalid create payload (analysis C2). Runs as a
 * super admin so the admin-only deletes are exercised too.
 */

interface ResourceSpec {
  path: string;
  table: string;
  archivable: boolean;
  /** Generic update endpoint exists (task-comments has none). */
  updatable: boolean;
  /** A valid partial update body whose echo proves the write landed. */
  patch?: Record<string, unknown>;
}

const RESOURCES: ResourceSpec[] = [
  {
    path: 'clients',
    table: 'clients',
    archivable: true,
    updatable: true,
    patch: { phone: '+260977000111' },
  },
  {
    path: 'leads',
    table: 'leads',
    archivable: true,
    updatable: true,
    patch: { notes: 'updated' },
  },
  {
    path: 'quotes',
    table: 'quotes',
    archivable: true,
    updatable: true,
    patch: { notes: 'updated' },
  },
  {
    path: 'quote-items',
    table: 'quote_items',
    archivable: false,
    updatable: true,
    patch: { description: 'updated' },
  },
  {
    path: 'projects',
    table: 'projects',
    archivable: true,
    updatable: true,
    patch: { description: 'updated' },
  },
  {
    path: 'project-phases',
    table: 'project_phases',
    archivable: false,
    updatable: true,
    patch: { name: 'Phase 2' },
  },
  {
    path: 'project-milestones',
    table: 'project_milestones',
    archivable: false,
    updatable: true,
    patch: { title: 'M2' },
  },
  {
    path: 'epics',
    table: 'epics',
    archivable: false,
    updatable: true,
    patch: { description: 'updated' },
  },
  {
    path: 'sprints',
    table: 'sprints',
    archivable: false,
    updatable: true,
    patch: { goal: 'ship it' },
  },
  {
    path: 'releases',
    table: 'releases',
    archivable: false,
    updatable: true,
    patch: { notes: 'updated' },
  },
  {
    path: 'tasks',
    table: 'tasks',
    archivable: true,
    updatable: true,
    patch: { description: 'updated' },
  },
  {
    path: 'task-comments',
    table: 'task_comments',
    archivable: false,
    updatable: false,
  },
  {
    path: 'invoices',
    table: 'invoices',
    archivable: true,
    updatable: true,
    patch: { notes: 'updated' },
  },
  {
    path: 'invoice-items',
    table: 'invoice_items',
    archivable: false,
    updatable: true,
    patch: { description: 'updated' },
  },
  {
    path: 'payments',
    table: 'payments',
    archivable: true,
    updatable: true,
    patch: { notes: 'updated' },
  },
  {
    path: 'expenses',
    table: 'expenses',
    archivable: true,
    updatable: true,
    patch: { description: 'updated' },
  },
  {
    path: 'inventory-items',
    table: 'inventory_items',
    archivable: true,
    updatable: true,
    patch: { location: 'Shelf B' },
  },
  {
    path: 'stock-movements',
    table: 'stock_movements',
    archivable: false,
    updatable: true,
    patch: { notes: 'updated' },
  },
  {
    path: 'suppliers',
    table: 'suppliers',
    archivable: true,
    updatable: true,
    patch: { notes: 'updated' },
  },
  {
    path: 'purchase-orders',
    table: 'supplier_purchase_orders',
    archivable: true,
    updatable: true,
    patch: { notes: 'updated' },
  },
  {
    path: 'purchase-order-items',
    table: 'purchase_order_items',
    archivable: false,
    updatable: true,
    patch: { description: 'updated' },
  },
  {
    path: 'production-jobs',
    table: 'production_jobs',
    archivable: true,
    updatable: true,
    patch: { notes: 'updated' },
  },
  {
    path: 'print-runs',
    table: 'print_runs',
    archivable: true,
    updatable: true,
    patch: { notes: 'updated' },
  },
  {
    path: 'design-briefs',
    table: 'design_briefs',
    archivable: true,
    updatable: true,
    patch: { objective: 'updated' },
  },
  {
    path: 'machines',
    table: 'machines',
    archivable: true,
    updatable: true,
    patch: { notes: 'updated' },
  },
  {
    path: 'workstations',
    table: 'workstations',
    archivable: true,
    updatable: true,
    patch: { stage: 'finishing' },
  },
  {
    path: 'maintenance-schedules',
    table: 'maintenance_schedules',
    archivable: true,
    updatable: true,
    patch: { notes: 'updated' },
  },
  {
    path: 'client-assets',
    table: 'client_assets',
    archivable: true,
    updatable: true,
    patch: { notes: 'updated' },
  },
  {
    path: 'support-tickets',
    table: 'support_tickets',
    archivable: true,
    updatable: true,
    patch: { description: 'updated' },
  },
  {
    path: 'approvals',
    table: 'approvals',
    archivable: true,
    updatable: true,
    patch: { feedback: 'looks good' },
  },
];

describe('resources CRUD (e2e)', () => {
  let t: TestApp;
  let adminToken: string;
  const http = () => request(t.app.getHttpServer());
  const as = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());
  beforeEach(async () => {
    await truncateAll(t.dataSource);
    adminToken = (await signedInAs(t.app, t.dataSource, [AppRole.SUPER_ADMIN]))
      .token;
  });

  describe.each(RESOURCES)('$path', (spec) => {
    it('rejects an invalid create payload with 400', async () => {
      await http()
        .post(`/api/v1/${spec.path}`)
        .set(as(adminToken))
        .send({})
        .expect(400);
    });

    it('supports the full lifecycle', async () => {
      const payload = await createPayload(t.dataSource, spec.table);

      // create
      const created = await http()
        .post(`/api/v1/${spec.path}`)
        .set(as(adminToken))
        .send(payload)
        .expect(201);
      const id = created.body.id as string;
      expect(id).toBeDefined();

      // get
      await http()
        .get(`/api/v1/${spec.path}/${id}`)
        .set(as(adminToken))
        .expect(200);

      // list (default) contains it
      const listed = await http()
        .get(`/api/v1/${spec.path}?take=1000`)
        .set(as(adminToken))
        .expect(200);
      expect(listed.body.data.map((r: { id: string }) => r.id)).toContain(id);

      // update
      if (spec.updatable && spec.patch) {
        const updated = await http()
          .patch(`/api/v1/${spec.path}/${id}`)
          .set(as(adminToken))
          .send(spec.patch)
          .expect(200);
        const [[key, value]] = Object.entries(spec.patch);
        expect(updated.body[key]).toBe(value);
      }

      // archive / restore
      if (spec.archivable) {
        await http()
          .post(`/api/v1/${spec.path}/${id}/archive`)
          .set(as(adminToken))
          .expect(200);
        const afterArchive = await http()
          .get(`/api/v1/${spec.path}?take=1000`)
          .set(as(adminToken))
          .expect(200);
        expect(
          afterArchive.body.data.map((r: { id: string }) => r.id),
        ).not.toContain(id);
        const archivedList = await http()
          .get(`/api/v1/${spec.path}?take=1000&archived=true`)
          .set(as(adminToken))
          .expect(200);
        expect(
          archivedList.body.data.map((r: { id: string }) => r.id),
        ).toContain(id);
        await http()
          .post(`/api/v1/${spec.path}/${id}/restore`)
          .set(as(adminToken))
          .expect(200);
      }

      // delete (admin)
      await http()
        .delete(`/api/v1/${spec.path}/${id}`)
        .set(as(adminToken))
        .expect(204);
      await http()
        .get(`/api/v1/${spec.path}/${id}`)
        .set(as(adminToken))
        .expect(404);
    });
  });

  it('finance-ledger is admin read-only (no create endpoint)', async () => {
    await insertRow(t.dataSource, 'finance_ledger');
    const res = await http()
      .get('/api/v1/finance-ledger')
      .set(as(adminToken))
      .expect(200);
    expect(res.body.meta.itemCount).toBeGreaterThanOrEqual(1);
    // the create route does not exist
    await http()
      .post('/api/v1/finance-ledger')
      .set(as(adminToken))
      .send({ description: 'x', amount: '1', kind: 'manual' })
      .expect(404);
  });
});
