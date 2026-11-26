import * as request from 'supertest';

import { createTestApp, truncateAll, type TestApp } from './utils/test-app';
import { signedInAs } from './utils/auth';
import { AppRole } from '../src/constants';

describe('app (e2e)', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp();
  });
  beforeEach(() => truncateAll(t.dataSource));
  afterAll(() => t.close());

  it('GET /api/v1/health is public', () =>
    request(t.app.getHttpServer())
      .get('/api/v1/health')
      .expect(200, { status: 'ok' }));

  it('GET /api/v1/auth/me requires a token (contract error shape)', async () => {
    const response = await request(t.app.getHttpServer())
      .get('/api/v1/auth/me')
      .expect(401);
    expect(response.body).toMatchObject({
      statusCode: 401,
      path: '/api/v1/auth/me',
    });
  });

  it('GET /api/v1/auth/me returns the caller with derived access', async () => {
    const user = await signedInAs(t.app, t.dataSource, [
      AppRole.FINANCE_OFFICER,
    ]);
    const response = await request(t.app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${user.token}`)
      .expect(200);
    expect(response.body).toMatchObject({
      id: user.id,
      email: user.email,
      roles: [AppRole.FINANCE_OFFICER],
      isStaff: true,
      isAdmin: false,
      portalClientIds: [],
    });
  });

  it('rejects a token whose session was revoked', async () => {
    const user = await signedInAs(t.app, t.dataSource, [AppRole.DRIVER]);
    await t.dataSource.query(
      'UPDATE sessions SET revoked_at = now() WHERE user_id = $1',
      [user.id],
    );
    await request(t.app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${user.token}`)
      .expect(401);
  });
});
