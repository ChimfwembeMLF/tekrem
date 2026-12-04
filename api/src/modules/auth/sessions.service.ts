import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'crypto';
import { DataSource, IsNull, MoreThan, type EntityManager } from 'typeorm';

import { SessionEntity } from './entities/session.entity';

/** Reuse of the previous token within this window is two tabs refreshing at once, not theft. */
const REUSE_GRACE_MS = 30_000;

export interface SessionMeta {
  userAgent?: string | null;
  ip?: string | null;
}

export interface IssuedSession {
  session: SessionEntity;
  /** Raw refresh token: returned once in the cookie, never stored. */
  refreshToken: string;
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function newToken(): string {
  return randomBytes(32).toString('base64url');
}

/** Refresh-token sessions with rotation and reuse detection (research R3). */
@Injectable()
export class SessionsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly config: ConfigService,
  ) {}

  private expiry(): Date {
    const days = this.config.getOrThrow<number>('REFRESH_TTL_DAYS');
    return new Date(Date.now() + days * 86_400_000);
  }

  async create(
    userId: string,
    meta: SessionMeta,
    manager?: EntityManager,
  ): Promise<IssuedSession> {
    const repository = (manager ?? this.dataSource).getRepository(
      SessionEntity,
    );
    const refreshToken = newToken();
    const session = await repository.save(
      repository.create({
        userId,
        refreshTokenHash: hashToken(refreshToken),
        expiresAt: this.expiry(),
        userAgent: meta.userAgent ?? null,
        ip: meta.ip ?? null,
      }),
    );
    return { session, refreshToken };
  }

  /** Exchanges a refresh token for a new one. Throws 401 for anything but a live session. */
  async rotate(
    refreshToken: string,
    meta: SessionMeta,
  ): Promise<IssuedSession> {
    const presented = hashToken(refreshToken);
    const outcome = await this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(SessionEntity);
      let session = await repository.findOne({
        where: { refreshTokenHash: presented },
        lock: { mode: 'pessimistic_write' },
      });
      if (!session) {
        session = await repository.findOne({
          where: { previousTokenHash: presented },
          lock: { mode: 'pessimistic_write' },
        });
        if (!session) {
          throw new UnauthorizedException();
        }
        const sinceRotation = Date.now() - session.updatedAt.getTime();
        if (sinceRotation > REUSE_GRACE_MS) {
          // An old token came back long after rotation: assume it was stolen. The revocation
          // happens after this transaction, because throwing here would roll it back.
          return { stolenSessionId: session.id };
        }
      }
      if (!session.isActive()) {
        throw new UnauthorizedException();
      }
      const next = newToken();
      session.previousTokenHash =
        session.refreshTokenHash === presented
          ? presented
          : session.previousTokenHash;
      session.refreshTokenHash = hashToken(next);
      session.expiresAt = this.expiry();
      session.userAgent = meta.userAgent ?? session.userAgent;
      session.ip = meta.ip ?? session.ip;
      return { session: await repository.save(session), refreshToken: next };
    });
    if ('stolenSessionId' in outcome) {
      await this.revoke(outcome.stolenSessionId);
      throw new UnauthorizedException();
    }
    return outcome;
  }

  /** A user's live sessions (not revoked, not expired), most recently used first. */
  listActive(userId: string): Promise<SessionEntity[]> {
    return this.dataSource.getRepository(SessionEntity).find({
      where: { userId, revokedAt: IsNull(), expiresAt: MoreThan(new Date()) },
      order: { updatedAt: 'DESC' },
    });
  }

  async revoke(sessionId: string): Promise<void> {
    await this.dataSource
      .getRepository(SessionEntity)
      .update(
        { id: sessionId, revokedAt: IsNull() },
        { revokedAt: new Date() },
      );
  }

  async revokeAllForUser(
    userId: string,
    manager?: EntityManager,
  ): Promise<void> {
    await (manager ?? this.dataSource)
      .getRepository(SessionEntity)
      .update({ userId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }
}
