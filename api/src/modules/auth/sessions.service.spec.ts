import { UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { FindOperator, type DataSource } from 'typeorm';

import { SessionEntity } from './entities/session.entity';
import { SessionsService, hashToken } from './sessions.service';

/** In-memory stand-in for the sessions table. */
function fakeDataSource() {
  const rows: SessionEntity[] = [];
  let seq = 0;
  const matches = (row: SessionEntity, where: Record<string, unknown>) =>
    Object.entries(where).every(([key, value]) => {
      const actual = row[key as keyof SessionEntity];
      // Supports TypeORM's IsNull() operator, as the service uses it.
      if (value instanceof FindOperator && value.type === 'isNull')
        return actual === null;
      return actual === value;
    });
  const repository = {
    create: (values: Partial<SessionEntity>) =>
      Object.assign(new SessionEntity(), values),
    save: async (row: SessionEntity) => {
      if (!row.id) {
        seq += 1;
        row.id = `s${seq}`;
        row.revokedAt ??= null;
        row.previousTokenHash ??= null;
        rows.push(row);
      }
      row.updatedAt = new Date();
      return row;
    },
    findOne: async ({ where }: { where: Record<string, unknown> }) =>
      rows.find((row) => matches(row, where)) ?? null,
    update: async (
      where: Record<string, unknown>,
      values: Partial<SessionEntity>,
    ) => {
      rows
        .filter((row) => matches(row, where))
        .forEach((row) => Object.assign(row, values));
    },
  };
  const manager = { getRepository: () => repository };
  const dataSource = {
    getRepository: () => repository,
    transaction: async (work: (m: typeof manager) => unknown) => work(manager),
  } as unknown as DataSource;
  return { dataSource, rows };
}

const config = { getOrThrow: () => 30 } as unknown as ConfigService;
const meta = { userAgent: 'jest', ip: '127.0.0.1' };

describe('SessionsService', () => {
  it('creates a session storing only the SHA-256 of a random token', async () => {
    const { dataSource, rows } = fakeDataSource();
    const { session, refreshToken } = await new SessionsService(
      dataSource,
      config,
    ).create('u1', meta);
    expect(refreshToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(rows[0].refreshTokenHash).toBe(hashToken(refreshToken));
    expect(rows[0].refreshTokenHash).not.toContain(refreshToken);
    const days = (session.expiresAt.getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(29.9);
    expect(days).toBeLessThanOrEqual(30);
  });

  it('rotates: the new token works, the old one becomes the previous hash', async () => {
    const { dataSource, rows } = fakeDataSource();
    const sessions = new SessionsService(dataSource, config);
    const { refreshToken } = await sessions.create('u1', meta);
    const rotated = await sessions.rotate(refreshToken, meta);
    expect(rotated.refreshToken).not.toBe(refreshToken);
    expect(rows[0].refreshTokenHash).toBe(hashToken(rotated.refreshToken));
    expect(rows[0].previousTokenHash).toBe(hashToken(refreshToken));
    await expect(
      sessions.rotate(rotated.refreshToken, meta),
    ).resolves.toBeDefined();
  });

  it('allows reuse of the previous token inside the grace window (two tabs)', async () => {
    const { dataSource } = fakeDataSource();
    const sessions = new SessionsService(dataSource, config);
    const { refreshToken } = await sessions.create('u1', meta);
    await sessions.rotate(refreshToken, meta);
    await expect(sessions.rotate(refreshToken, meta)).resolves.toBeDefined();
  });

  it('revokes the session when an old token is reused after the grace window', async () => {
    const { dataSource, rows } = fakeDataSource();
    const sessions = new SessionsService(dataSource, config);
    const { refreshToken } = await sessions.create('u1', meta);
    const rotated = await sessions.rotate(refreshToken, meta);
    rows[0].updatedAt = new Date(Date.now() - 60_000);
    await expect(sessions.rotate(refreshToken, meta)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(rows[0].revokedAt).toBeInstanceOf(Date);
    await expect(
      sessions.rotate(rotated.refreshToken, meta),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects unknown, expired and revoked tokens', async () => {
    const { dataSource, rows } = fakeDataSource();
    const sessions = new SessionsService(dataSource, config);
    await expect(sessions.rotate('unknown', meta)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );

    const expired = await sessions.create('u1', meta);
    rows[0].expiresAt = new Date(Date.now() - 1);
    await expect(
      sessions.rotate(expired.refreshToken, meta),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    const revoked = await sessions.create('u1', meta);
    await sessions.revoke(rows[1].id);
    await expect(
      sessions.rotate(revoked.refreshToken, meta),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('revokes every active session of a user', async () => {
    const { dataSource, rows } = fakeDataSource();
    const sessions = new SessionsService(dataSource, config);
    await sessions.create('u1', meta);
    await sessions.create('u1', meta);
    await sessions.create('u2', meta);
    await sessions.revokeAllForUser('u1');
    expect(rows.map((row) => [row.userId, row.revokedAt !== null])).toEqual([
      ['u1', true],
      ['u1', true],
      ['u2', false],
    ]);
  });
});
