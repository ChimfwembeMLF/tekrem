import { UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Repository } from 'typeorm';

import type { AccessContextFactory } from '../../../common/access';
import { UserStatus } from '../../../constants';
import { SessionEntity } from '../entities/session.entity';
import { JwtStrategy } from './jwt-strategy';

const userId = '00000000-0000-0000-0000-000000000001';
const sessionId = '00000000-0000-0000-0000-0000000000aa';

function session(overrides: Partial<SessionEntity> = {}): SessionEntity {
  return Object.assign(new SessionEntity(), {
    id: sessionId,
    userId,
    revokedAt: null,
    expiresAt: new Date(Date.now() + 60_000),
    user: { id: userId, status: UserStatus.ACTIVE },
    ...overrides,
  });
}

function strategyWith(found: SessionEntity | null) {
  const sessions = { findOne: jest.fn().mockResolvedValue(found) };
  const context = {
    userId,
    sessionId,
    roles: [],
    isStaff: false,
    isAdmin: false,
    portalClientIds: [],
  };
  const factory = { build: jest.fn().mockResolvedValue(context) };
  const config = { getOrThrow: () => 'secret' } as unknown as ConfigService;
  const strategy = new JwtStrategy(
    config,
    sessions as unknown as Repository<SessionEntity>,
    factory as unknown as AccessContextFactory,
  );
  return { strategy, sessions, factory, context };
}

describe('JwtStrategy.validate', () => {
  it('returns the access context for an active session of an active user', async () => {
    const { strategy, factory, context } = strategyWith(session());
    await expect(
      strategy.validate({ sub: userId, sid: sessionId }),
    ).resolves.toBe(context);
    expect(factory.build).toHaveBeenCalledWith(userId, sessionId);
  });

  it.each([
    ['the payload is malformed', null, { sub: userId }],
    ['the session does not exist', null, { sub: userId, sid: sessionId }],
    [
      'the session is revoked',
      session({ revokedAt: new Date() }),
      { sub: userId, sid: sessionId },
    ],
    [
      'the session is expired',
      session({ expiresAt: new Date(Date.now() - 1) }),
      { sub: userId, sid: sessionId },
    ],
    [
      'the session belongs to another user',
      session({ userId: 'other' }),
      { sub: userId, sid: sessionId },
    ],
    [
      'the user is disabled',
      session({ user: { status: UserStatus.DISABLED } as never }),
      { sub: userId, sid: sessionId },
    ],
  ])('rejects when %s', async (_case, found, payload) => {
    const { strategy } = strategyWith(found);
    await expect(strategy.validate(payload as never)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
