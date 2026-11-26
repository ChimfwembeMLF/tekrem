import * as request from 'supertest';

import { MailService } from '../src/modules/mail/mail.service';
import { GoogleIdTokenVerifier } from '../src/modules/auth/google-id-token.verifier';
import { AppRole, UserStatus } from '../src/constants';
import { createUser } from './utils/auth';
import { FakeGoogleVerifier, FakeMailService } from './utils/fakes';
import { createTestApp, truncateAll, type TestApp } from './utils/test-app';

const PASSWORD = 'Str0ng!Passw0rd';

/** contracts/auth.md — every guarantee is exercised here (Constitution VI). */
describe('auth (e2e)', () => {
  let t: TestApp;
  let mail: FakeMailService;
  let google: FakeGoogleVerifier;
  const http = () => request(t.app.getHttpServer());

  beforeAll(async () => {
    mail = new FakeMailService();
    google = new FakeGoogleVerifier();
    t = await createTestApp((builder) =>
      builder
        .overrideProvider(MailService)
        .useValue(mail)
        .overrideProvider(GoogleIdTokenVerifier)
        .useValue(google),
    );
  });
  beforeEach(async () => {
    await truncateAll(t.dataSource);
    mail.sent.length = 0;
  });
  afterAll(() => t.close());

  const refreshCookie = (res: request.Response): string => {
    const header = res.headers['set-cookie'] as unknown as string[] | undefined;
    const cookie = header?.find((c) => c.startsWith('rt='));
    if (!cookie) throw new Error('No refresh cookie set');
    return cookie.split(';')[0];
  };

  async function registerAndVerify(email: string, password = PASSWORD) {
    await http()
      .post('/api/v1/auth/register')
      .send({ email, password })
      .expect(202);
    return http()
      .post('/api/v1/auth/verify-email')
      .send({ token: mail.lastToken(email) });
  }

  describe('register + verify', () => {
    it('accepts a registration and sends a verification link', async () => {
      const res = await http()
        .post('/api/v1/auth/register')
        .send({
          email: 'New.Person@Example.test',
          password: PASSWORD,
          fullName: 'New Person',
        })
        .expect(202);
      expect(res.body).toEqual({ status: 'pending_verification' });
      expect(mail.sent).toEqual([
        expect.objectContaining({
          to: 'new.person@example.test',
          kind: 'verification',
        }),
      ]);
      expect(mail.sent[0].link).toMatch(
        /^http:\/\/localhost:8080\/auth\/verify\?token=/,
      );
    });

    it('rejects weak passwords and bad emails with 400 listing every problem', async () => {
      const res = await http()
        .post('/api/v1/auth/register')
        .send({ email: 'not-an-email', password: 'short' })
        .expect(400);
      expect(res.body.message.length).toBeGreaterThanOrEqual(2);
    });

    it('answers 202 for an existing active email without revealing it (mails the owner)', async () => {
      await createUser(t.dataSource, { email: 'taken@example.test' });
      const res = await http()
        .post('/api/v1/auth/register')
        .send({ email: 'taken@example.test', password: PASSWORD })
        .expect(202);
      expect(res.body).toEqual({ status: 'pending_verification' });
      expect(mail.sent).toEqual([
        { to: 'taken@example.test', kind: 'already-registered' },
      ]);
    });

    it('signs the user in on verification with an HttpOnly refresh cookie', async () => {
      const res = await registerAndVerify('ada@example.test');
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        accessToken: expect.any(String),
        expiresIn: 900,
        user: { email: 'ada@example.test', fullName: 'ada' },
      });
      const cookie = (res.headers['set-cookie'] as unknown as string[]).find(
        (c) => c.startsWith('rt='),
      );
      expect(cookie).toMatch(/HttpOnly/i);
      expect(cookie).toMatch(/SameSite=Lax/i);
      expect(cookie).toMatch(/Path=\/api\/v1\/auth/);
    });

    it('rejects an unknown, reused or expired verification token with 400', async () => {
      await http()
        .post('/api/v1/auth/verify-email')
        .send({ token: 'nope' })
        .expect(400);
      await http()
        .post('/api/v1/auth/register')
        .send({ email: 'b@example.test', password: PASSWORD });
      const token = mail.lastToken('b@example.test');
      await http()
        .post('/api/v1/auth/verify-email')
        .send({ token })
        .expect(200);
      await http()
        .post('/api/v1/auth/verify-email')
        .send({ token })
        .expect(400);

      await http()
        .post('/api/v1/auth/register')
        .send({ email: 'c@example.test', password: PASSWORD });
      await t.dataSource.query(
        "UPDATE email_verifications SET expires_at = now() - interval '1 second'",
      );
      await http()
        .post('/api/v1/auth/verify-email')
        .send({ token: mail.lastToken('c@example.test') })
        .expect(400);
    });

    it('resends a verification link (always 202)', async () => {
      await http()
        .post('/api/v1/auth/register')
        .send({ email: 'r@example.test', password: PASSWORD });
      await http()
        .post('/api/v1/auth/resend-verification')
        .send({ email: 'r@example.test' })
        .expect(202);
      await http()
        .post('/api/v1/auth/resend-verification')
        .send({ email: 'nobody@example.test' })
        .expect(202);
      const links = mail.sent.filter(
        (m) => m.to === 'r@example.test' && m.kind === 'verification',
      );
      expect(links).toHaveLength(2);
      await http()
        .post('/api/v1/auth/verify-email')
        .send({ token: mail.lastToken('r@example.test') })
        .expect(200);
    });
  });

  describe('first super admin bootstrap (FR-008)', () => {
    it('gives the first activated account super_admin, and later ones no role', async () => {
      const first = await registerAndVerify('first@example.test');
      const second = await registerAndVerify('second@example.test');
      expect(first.body.user).toMatchObject({
        roles: [AppRole.SUPER_ADMIN],
        isAdmin: true,
      });
      expect(second.body.user).toMatchObject({ roles: [], isStaff: false });
    });

    it('grants super_admin exactly once when two accounts activate at the same time', async () => {
      for (const email of ['p@example.test', 'q@example.test']) {
        await http()
          .post('/api/v1/auth/register')
          .send({ email, password: PASSWORD });
      }
      await Promise.all(
        ['p@example.test', 'q@example.test'].map((email) =>
          http()
            .post('/api/v1/auth/verify-email')
            .send({ token: mail.lastToken(email) })
            .expect(200),
        ),
      );
      const [{ count }] = await t.dataSource.query(
        "SELECT count(*)::int AS count FROM user_roles WHERE role = 'super_admin'",
      );
      expect(count).toBe(1);
    });
  });

  describe('login', () => {
    it('signs in an active user with the right password', async () => {
      await registerAndVerify('l@example.test');
      const res = await http()
        .post('/api/v1/auth/login')
        .send({ email: 'L@example.test', password: PASSWORD })
        .expect(200);
      expect(res.body.user.email).toBe('l@example.test');
      expect(refreshCookie(res)).toMatch(/^rt=/);
    });

    it('returns the same 401 for wrong password, unknown, unverified and disabled accounts', async () => {
      await registerAndVerify('w@example.test');
      await http()
        .post('/api/v1/auth/register')
        .send({ email: 'u@example.test', password: PASSWORD });
      await registerAndVerify('d@example.test');
      await t.dataSource.query(
        "UPDATE users SET status = 'disabled' WHERE email = 'd@example.test'",
      );

      const attempts = [
        { email: 'w@example.test', password: 'Wr0ng!Password' },
        { email: 'nobody@example.test', password: PASSWORD },
        { email: 'u@example.test', password: PASSWORD },
        { email: 'd@example.test', password: PASSWORD },
      ];
      for (const body of attempts) {
        const res = await http()
          .post('/api/v1/auth/login')
          .send(body)
          .expect(401);
        expect(res.body.message).toBe('Invalid credentials');
      }
    });

    it('rate-limits repeated attempts for the same email with 429', async () => {
      const statuses: number[] = [];
      for (let i = 0; i < 7; i += 1) {
        const res = await http()
          .post('/api/v1/auth/login')
          .send({ email: 'brute@example.test', password: 'Wr0ng!Password' });
        statuses.push(res.status);
      }
      expect(statuses.slice(0, 5)).toEqual([401, 401, 401, 401, 401]);
      expect(statuses).toContain(429);
    });
  });

  describe('Google', () => {
    it('creates an active account from a verified Google identity', async () => {
      google.accept('id-token-1', {
        sub: 'g-1',
        email: 'g@example.test',
        emailVerified: true,
        name: 'Gee Oogle',
        picture: null,
      });
      const res = await http()
        .post('/api/v1/auth/google')
        .send({ idToken: 'id-token-1' })
        .expect(200);
      expect(res.body.user).toMatchObject({
        email: 'g@example.test',
        fullName: 'Gee Oogle',
      });
      // Same Google account → same user every time.
      const again = await http()
        .post('/api/v1/auth/google')
        .send({ idToken: 'id-token-1' })
        .expect(200);
      expect(again.body.user.id).toBe(res.body.user.id);
    });

    it('links to an existing email/password account with the same email (one user)', async () => {
      const existing = await registerAndVerify('both@example.test');
      google.accept('id-token-2', {
        sub: 'g-2',
        email: 'both@example.test',
        emailVerified: true,
        name: 'Both',
        picture: null,
      });
      const res = await http()
        .post('/api/v1/auth/google')
        .send({ idToken: 'id-token-2' })
        .expect(200);
      expect(res.body.user.id).toBe(existing.body.user.id);
    });

    it('rejects invalid tokens and unverified Google emails', async () => {
      await http()
        .post('/api/v1/auth/google')
        .send({ idToken: 'forged' })
        .expect(401);
      google.accept('id-token-3', {
        sub: 'g-3',
        email: 'x@example.test',
        emailVerified: false,
        name: 'X',
        picture: null,
      });
      await http()
        .post('/api/v1/auth/google')
        .send({ idToken: 'id-token-3' })
        .expect(401);
    });

    it('rejects a disabled account', async () => {
      await createUser(t.dataSource, {
        email: 'off@example.test',
        status: UserStatus.DISABLED,
      });
      google.accept('id-token-4', {
        sub: 'g-4',
        email: 'off@example.test',
        emailVerified: true,
        name: 'Off',
        picture: null,
      });
      await http()
        .post('/api/v1/auth/google')
        .send({ idToken: 'id-token-4' })
        .expect(401);
    });
  });

  describe('refresh, logout, me', () => {
    it('rotates the refresh token and returns a working access token', async () => {
      const signedIn = await registerAndVerify('s@example.test');
      const first = refreshCookie(signedIn);
      const res = await http()
        .post('/api/v1/auth/refresh')
        .set('Cookie', first)
        .expect(200);
      const second = refreshCookie(res);
      expect(second).not.toBe(first);
      await http()
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${res.body.accessToken}`)
        .expect(200);
    });

    it('treats reuse of an old refresh token after the grace window as theft and revokes the session', async () => {
      const signedIn = await registerAndVerify('theft@example.test');
      const stolen = refreshCookie(signedIn);
      const res = await http()
        .post('/api/v1/auth/refresh')
        .set('Cookie', stolen)
        .expect(200);
      await t.dataSource.query(
        "UPDATE sessions SET updated_at = now() - interval '5 minutes'",
      );
      await http()
        .post('/api/v1/auth/refresh')
        .set('Cookie', stolen)
        .expect(401);
      // The legitimate holder is signed out too.
      await http()
        .post('/api/v1/auth/refresh')
        .set('Cookie', refreshCookie(res))
        .expect(401);
      await http()
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${res.body.accessToken}`)
        .expect(401);
    });

    it('tolerates two tabs refreshing at once (reuse inside the grace window)', async () => {
      const signedIn = await registerAndVerify('tabs@example.test');
      const cookie = refreshCookie(signedIn);
      await http()
        .post('/api/v1/auth/refresh')
        .set('Cookie', cookie)
        .expect(200);
      await http()
        .post('/api/v1/auth/refresh')
        .set('Cookie', cookie)
        .expect(200);
    });

    it('rejects refresh without a cookie or with an expired session', async () => {
      await http().post('/api/v1/auth/refresh').expect(401);
      const signedIn = await registerAndVerify('exp@example.test');
      await t.dataSource.query(
        "UPDATE sessions SET expires_at = now() - interval '1 second'",
      );
      await http()
        .post('/api/v1/auth/refresh')
        .set('Cookie', refreshCookie(signedIn))
        .expect(401);
    });

    it('logs out: revokes the session and clears the cookie', async () => {
      const signedIn = await registerAndVerify('out@example.test');
      const res = await http()
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${signedIn.body.accessToken}`)
        .expect(204);
      expect(
        (res.headers['set-cookie'] as unknown as string[]).join(';'),
      ).toMatch(/rt=;/);
      await http()
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${signedIn.body.accessToken}`)
        .expect(401);
      await http()
        .post('/api/v1/auth/refresh')
        .set('Cookie', refreshCookie(signedIn))
        .expect(401);
    });

    it('requires a token for logout', async () => {
      await http().post('/api/v1/auth/logout').expect(401);
    });
  });
});
