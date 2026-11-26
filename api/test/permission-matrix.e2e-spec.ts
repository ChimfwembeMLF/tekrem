import * as request from 'supertest';

import { AppRole } from '../src/constants';
import {
  ACCESS_MATRIX,
  type AccessRule,
  type ActionRules,
  type ResourceAccess,
} from './fixtures/access-matrix';
import { createPayload, insertRow } from './fixtures/factories';
import { signedInAs } from './utils/auth';
import { createTestApp, truncateAll, type TestApp } from './utils/test-app';

/**
 * US2 (T055): the generated permission matrix. For every resource in access-matrix.ts and every
 * role class, the allowed/denied status of list, get, create, archive and delete must match the
 * former RLS (SC-003). Update's allowed paths need per-resource bodies and are covered by the
 * resources-crud lifecycle; here we assert update's *denied* paths and disabled routes.
 */

interface RoleClass {
  name: string;
  roles: AppRole[];
  isStaff: boolean;
  isAdmin: boolean;
}

const CLASSES: RoleClass[] = [
  { name: 'admin', roles: [AppRole.SUPER_ADMIN], isStaff: true, isAdmin: true },
  {
    name: 'staff',
    roles: [AppRole.SALES_EXECUTIVE],
    isStaff: true,
    isAdmin: false,
  },
  {
    name: 'customer',
    roles: [AppRole.CUSTOMER],
    isStaff: false,
    isAdmin: false,
  },
  { name: 'no-role', roles: [], isStaff: false, isAdmin: false },
];

function roleMatches(rules: ActionRules, cls: RoleClass): boolean {
  if (rules === 'none' || rules === 'workflow') return false;
  return (
    (cls.isAdmin && rules.includes('admin')) ||
    (cls.isStaff && rules.includes('staff'))
  );
}

type Visibility = 'visible' | 'filtered' | 'denied';

/** How a specific (not-owned) row appears to the caller under the read policy. */
function visibility(read: AccessRule[], cls: RoleClass): Visibility {
  if (roleMatches(read, cls)) return 'visible';
  if (read.includes('owner') || read.includes('portal')) return 'filtered';
  return 'denied';
}

describe('permission matrix (e2e)', () => {
  let t: TestApp;
  const http = () => request(t.app.getHttpServer());
  const as = (token: string) => ({ Authorization: `Bearer ${token}` });
  const tokens: Record<string, string> = {};

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());
  beforeEach(async () => {
    await truncateAll(t.dataSource);
    for (const cls of CLASSES) {
      tokens[cls.name] = (
        await signedInAs(t.app, t.dataSource, cls.roles)
      ).token;
    }
  });

  describe.each(ACCESS_MATRIX)('$resource', (res: ResourceAccess) => {
    it.each(CLASSES)('list as $name', async (cls) => {
      const expected = visibility(res.read, cls) === 'denied' ? 403 : 200;
      await http()
        .get(`/api/v1/${res.resource}`)
        .set(as(tokens[cls.name]))
        .expect(expected);
    });

    it.each(CLASSES)('get as $name', async (cls) => {
      const row = await insertRow(t.dataSource, res.table);
      const v = visibility(res.read, cls);
      const expected = v === 'visible' ? 200 : v === 'filtered' ? 404 : 403;
      await http()
        .get(`/api/v1/${res.resource}/${row.id}`)
        .set(as(tokens[cls.name]))
        .expect(expected);
    });

    it.each(CLASSES)('create as $name', async (cls) => {
      if (res.create === 'none') {
        await http()
          .post(`/api/v1/${res.resource}`)
          .set(as(tokens[cls.name]))
          .send({})
          .expect(404);
        return;
      }
      const payload = await createPayload(t.dataSource, res.table);
      const expected = roleMatches(res.create, cls) ? 201 : 403;
      await http()
        .post(`/api/v1/${res.resource}`)
        .set(as(tokens[cls.name]))
        .send(payload)
        .expect(expected);
    });

    if (Array.isArray(res.archive)) {
      it.each(CLASSES)('archive as $name', async (cls) => {
        const row = await insertRow(t.dataSource, res.table);
        const v = visibility(res.read, cls);
        const expected =
          v === 'denied'
            ? 403
            : v === 'filtered'
            ? 404
            : roleMatches(res.archive, cls)
            ? 200
            : 403;
        await http()
          .post(`/api/v1/${res.resource}/${row.id}/archive`)
          .set(as(tokens[cls.name]))
          .expect(expected);
      });
    }

    if (Array.isArray(res.remove)) {
      it.each(CLASSES)('delete as $name', async (cls) => {
        const row = await insertRow(t.dataSource, res.table);
        const v = visibility(res.read, cls);
        const expected =
          v === 'denied'
            ? 403
            : v === 'filtered'
            ? 404
            : roleMatches(res.remove, cls)
            ? 204
            : 403;
        await http()
          .delete(`/api/v1/${res.resource}/${row.id}`)
          .set(as(tokens[cls.name]))
          .expect(expected);
      });
    }

    // Update: disabled routes 404 for everyone; otherwise assert the denied paths.
    // A valid-but-unauthorised body is used so authorization (not validation) decides.
    const updateBody: Record<string, unknown> =
      res.resource === 'notifications' ? { read: true } : {};
    it.each(CLASSES)('update (denied paths) as $name', async (cls) => {
      const row = await insertRow(t.dataSource, res.table);
      if (res.update === 'none') {
        await http()
          .patch(`/api/v1/${res.resource}/${row.id}`)
          .set(as(tokens[cls.name]))
          .send(updateBody)
          .expect(404);
        return;
      }
      if (roleMatches(res.update, cls)) {
        return; // allowed paths need a per-resource body (see resources-crud spec)
      }
      const v = visibility(res.read, cls);
      const expected = v === 'filtered' ? 404 : 403;
      await http()
        .patch(`/api/v1/${res.resource}/${row.id}`)
        .set(as(tokens[cls.name]))
        .send(updateBody)
        .expect(expected);
    });
  });
});
