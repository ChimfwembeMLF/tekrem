import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Repository } from 'typeorm';

import { AccessContext, AccessContextFactory } from '../../../common/access';
import { UserStatus } from '../../../constants';
import { SessionEntity } from '../entities/session.entity';

/** Access-token claims: subject (user id) and session id. Nothing else (research R3). */
export interface AccessTokenPayload {
  sub: string;
  sid: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    @InjectRepository(SessionEntity)
    private readonly sessions: Repository<SessionEntity>,
    private readonly accessContextFactory: AccessContextFactory,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
      ignoreExpiration: false,
    });
  }

  /** Runs on every authenticated request; the result becomes `request.user`. */
  async validate(payload: Partial<AccessTokenPayload>): Promise<AccessContext> {
    if (!payload?.sub || !payload?.sid) {
      throw new UnauthorizedException();
    }
    const session = await this.sessions.findOne({
      where: { id: payload.sid },
      relations: { user: true },
    });
    if (
      !session ||
      session.userId !== payload.sub ||
      !session.isActive() ||
      session.user?.status !== UserStatus.ACTIVE
    ) {
      throw new UnauthorizedException();
    }
    return this.accessContextFactory.build(session.userId, session.id);
  }
}
