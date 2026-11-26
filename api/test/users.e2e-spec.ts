import * as request from 'supertest';

import { AppRole } from '../src/constants';
import { signedInAs } from './utils/auth';
import { createTestApp, truncateAll, type TestApp } from './utils/test-app';

/** contracts/auth.md § User and role administration. */
describe('users (e2e)', () => {
  let t: TestApp;
  const http = () => request(t.app.getHttpServer());
  const as = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    t = await createTestApp();
  });
  beforeEach(() => truncateAll(t.dataSource));
  afterAll(() => t.close());

  it('lists profiles for any signed-in user, without secrets', async () => {
    const customer = await signedInAs(t.app, t.dataSource, [AppRole.CUSTOMER]);
    await signedInAs(t.app, t.dataSource, [AppRole.DRIVER]);
    const res = await http()
      .get('/api/v1/users')
      .set(as(customer.token))
      .expect(200);
    expect(res.body.meta.itemCount).toBe(2);
    expect(Object.keys(res.body.data[0]).sort()).toEqual(
      [
        'avatarUrl',
        'createdAt',
        'email',
        'fullName',
        'id',
        'jobTitle',
        'phone',
        'status',
        'updatedAt',
      ].sort(),
    );
    await http().get('/api/v1/users').expect(401);
  });

  it('lets users edit their own profile only (validated)', async () => {
    const me = await signedInAs(t.app, t.dataSource, []);
    const res = await http()
      .patch('/api/v1/users/me')
      .set(as(me.token))
      .send({
        fullName: 'Renamed',
        jobTitle: 'Designer',
        email: 'hijack@example.test',
      })
      .expect(200);
    expect(res.body).toMatchObject({
      fullName: 'Renamed',
      jobTitle: 'Designer',
      email: me.email,
    });
    await http()
      .patch('/api/v1/users/me')
      .set(as(me.token))
      .send({ fullName: '' })
      .expect(400);
  });

  it('shows a user their own roles; only super admins see others', async () => {
    const driver = await signedInAs(t.app, t.dataSource, [AppRole.DRIVER]);
    const other = await signedInAs(t.app, t.dataSource, [AppRole.RECEPTIONIST]);
    const admin = await signedInAs(t.app, t.dataSource, [AppRole.SUPER_ADMIN]);
    await http()
      .get(`/api/v1/users/${driver.id}/roles`)
      .set(as(driver.token))
      .expect(200, { roles: [AppRole.DRIVER] });
    await http()
      .get(`/api/v1/users/${other.id}/roles`)
      .set(as(driver.token))
      .expect(403);
    await http()
      .get(`/api/v1/users/${other.id}/roles`)
      .set(as(admin.token))
      .expect(200);
  });

  it('only super admins set roles (managing directors cannot), with validation', async () => {
    const target = await signedInAs(t.app, t.dataSource, []);
    const md = await signedInAs(t.app, t.dataSource, [
      AppRole.MANAGING_DIRECTOR,
    ]);
    const admin = await signedInAs(t.app, t.dataSource, [AppRole.SUPER_ADMIN]);
    const body = { roles: [AppRole.FINANCE_OFFICER, AppRole.SALES_EXECUTIVE] };

    await http()
      .put(`/api/v1/users/${target.id}/roles`)
      .set(as(md.token))
      .send(body)
      .expect(403);
    await http()
      .put(`/api/v1/users/${target.id}/roles`)
      .set(as(admin.token))
      .send({ roles: ['wizard'] })
      .expect(400);
    const res = await http()
      .put(`/api/v1/users/${target.id}/roles`)
      .set(as(admin.token))
      .send(body)
      .expect(200);
    expect(res.body.roles.sort()).toEqual(body.roles.sort());
  });

  it('applies a role change on the very next request with the same token', async () => {
    const target = await signedInAs(t.app, t.dataSource, []);
    const admin = await signedInAs(t.app, t.dataSource, [AppRole.SUPER_ADMIN]);
    const before = await http()
      .get('/api/v1/auth/me')
      .set(as(target.token))
      .expect(200);
    expect(before.body.isStaff).toBe(false);
    await http()
      .put(`/api/v1/users/${target.id}/roles`)
      .set(as(admin.token))
      .send({ roles: [AppRole.PRINT_OPERATOR] })
      .expect(200);
    const after = await http()
      .get('/api/v1/auth/me')
      .set(as(target.token))
      .expect(200);
    expect(after.body).toMatchObject({
      isStaff: true,
      roles: [AppRole.PRINT_OPERATOR],
    });
  });

  it('refuses to remove the last super admin (409)', async () => {
    const admin = await signedInAs(t.app, t.dataSource, [AppRole.SUPER_ADMIN]);
    await http()
      .put(`/api/v1/users/${admin.id}/roles`)
      .set(as(admin.token))
      .send({ roles: [AppRole.MANAGING_DIRECTOR] })
      .expect(409);
    await http()
      .patch(`/api/v1/users/${admin.id}/status`)
      .set(as(admin.token))
      .send({ status: 'disabled' })
      .expect(409);
  });

  it('disabling a user revokes their sessions immediately', async () => {
    const target = await signedInAs(t.app, t.dataSource, [AppRole.DRIVER]);
    const admin = await signedInAs(t.app, t.dataSource, [AppRole.SUPER_ADMIN]);
    await http()
      .patch(`/api/v1/users/${target.id}/status`)
      .set(as(admin.token))
      .send({ status: 'disabled' })
      .expect(200);
    await http().get('/api/v1/auth/me').set(as(target.token)).expect(401);
    await http()
      .patch(`/api/v1/users/${target.id}/status`)
      .set(as(admin.token))
      .send({ status: 'unclaimed' })
      .expect(400);
  });

  it('returns 404 for unknown users and 400 for malformed ids', async () => {
    const admin = await signedInAs(t.app, t.dataSource, [AppRole.SUPER_ADMIN]);
    await http()
      .get('/api/v1/users/00000000-0000-4000-8000-000000000000/roles')
      .set(as(admin.token))
      .expect(404);
    await http()
      .get('/api/v1/users/not-a-uuid/roles')
      .set(as(admin.token))
      .expect(400);
  });
});
