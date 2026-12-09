import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomBytes } from 'crypto';
import { DataSource, IsNull, type EntityManager } from 'typeorm';

import { AccessContextFactory, type AccessContext } from '../../common/access';
import { generateHash, validateHash } from '../../common/utils';
import { AppRole, ClientStatus, UserStatus } from '../../constants';
import { ClientEntity } from '../crm/entities/client.entity';
import { MailService } from '../mail/mail.service';
import type { OtpPurpose } from '../sms/entities/otp-code.entity';
import { OtpService } from '../sms/otp.service';
import { UserRoleEntity } from '../user/entities/user-role.entity';
import { UserEntity } from '../user/entities/user.entity';
import { lockSuperAdmins } from '../user/super-admin.lock';
import { UserService } from '../user/user.service';
import { AuthResponseDto } from './dtos/auth-response.dto';
import { CurrentUserDto } from './dtos/current-user.dto';
import type { LoginDto } from './dtos/login.dto';
import type { RegisterDto } from './dtos/register.dto';
import { EmailVerificationEntity } from './entities/email-verification.entity';
import { PasswordResetEntity } from './entities/password-reset.entity';
import { GoogleIdTokenVerifier } from './google-id-token.verifier';
import {
  hashToken,
  SessionsService,
  type SessionMeta,
} from './sessions.service';
import type { AccessTokenPayload } from './strategies/jwt-strategy';

const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 60 * 60 * 1000;
const INVALID_CREDENTIALS = 'Invalid credentials';
/** Compared against when no account exists, so failures take the same time. */
const DUMMY_HASH = generateHash(randomBytes(16).toString('hex'));

/** All 2FA flows (login challenge, setup, disable) share one OTP purpose. */
const TWO_FACTOR_PURPOSE: OtpPurpose = 'login_2fa';
/** Lifetime of the login challenge token; matches the OTP code's own TTL. */
const CHALLENGE_TTL_SECONDS = 5 * 60;

/** The response body plus the refresh token the controller puts in the cookie. */
export interface SignedIn {
  response: AuthResponseDto;
  refreshToken: string;
}

/** Returned by {@link AuthService.login} when the account requires an SMS second factor. */
export interface TwoFactorChallenge {
  twoFactorRequired: true;
  challengeToken: string;
  phoneHint: string;
  expiresInSeconds: number;
}

/** Narrows a login result to the 2FA challenge branch. */
export function isTwoFactorChallenge(
  result: SignedIn | TwoFactorChallenge,
): result is TwoFactorChallenge {
  return 'twoFactorRequired' in result;
}

interface ChallengeTokenPayload {
  sub: string;
  typ: '2fa';
}

@Injectable()
export class AuthService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly userService: UserService,
    private readonly sessions: SessionsService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly mail: MailService,
    private readonly google: GoogleIdTokenVerifier,
    private readonly accessContextFactory: AccessContextFactory,
    private readonly otp: OtpService,
  ) {}

  // ------------------------------------------------------------ registration

  /** Always "accepted": the response never reveals whether the email has an account. */
  async register(dto: RegisterDto): Promise<void> {
    const users = this.dataSource.getRepository(UserEntity);
    let user = await users.findOneBy({ email: dto.email });

    if (
      user &&
      (user.status === UserStatus.ACTIVE || user.status === UserStatus.DISABLED)
    ) {
      await this.mail.sendAlreadyRegistered(user.email);
      return;
    }
    if (!user) {
      user = await users.save(
        users.create({
          email: dto.email,
          fullName: dto.fullName ?? dto.email.split('@')[0],
          status: UserStatus.PENDING_VERIFICATION,
        }),
      );
    } else if (
      dto.fullName &&
      user.status === UserStatus.PENDING_VERIFICATION
    ) {
      await users.update({ id: user.id }, { fullName: dto.fullName });
    }
    // An `unclaimed` portal invitee stays unclaimed until the link is used.
    await this.sendVerification(user, generateHash(dto.password));
  }

  async resendVerification(email: string): Promise<void> {
    const user = await this.dataSource
      .getRepository(UserEntity)
      .findOneBy({ email });
    if (
      !user ||
      (user.status !== UserStatus.PENDING_VERIFICATION &&
        user.status !== UserStatus.UNCLAIMED)
    ) {
      return;
    }
    const latest = await this.dataSource
      .getRepository(EmailVerificationEntity)
      .createQueryBuilder('v')
      .addSelect('v.pendingPasswordHash')
      .where('v.userId = :userId AND v.usedAt IS NULL', { userId: user.id })
      .orderBy('v.createdAt', 'DESC')
      .getOne();
    if (latest?.pendingPasswordHash) {
      await this.sendVerification(user, latest.pendingPasswordHash);
    }
  }

  /** Activates the account, sets its password and signs it in. */
  async verifyEmail(token: string, meta: SessionMeta): Promise<SignedIn> {
    const userId = await this.dataSource.transaction(async (manager) => {
      const verification = await manager
        .getRepository(EmailVerificationEntity)
        .createQueryBuilder('v')
        .addSelect('v.pendingPasswordHash')
        .setLock('pessimistic_write')
        .where(
          'v.tokenHash = :hash AND v.usedAt IS NULL AND v.expiresAt > now()',
          {
            hash: hashToken(token),
          },
        )
        .getOne();
      const user = verification
        ? await manager
            .getRepository(UserEntity)
            .findOneBy({ id: verification.userId })
        : null;
      if (!verification || !user || user.status === UserStatus.DISABLED) {
        throw new BadRequestException(
          'This verification link is invalid or has expired',
        );
      }
      await manager
        .getRepository(EmailVerificationEntity)
        .update({ id: verification.id }, { usedAt: new Date() });
      await manager.getRepository(UserEntity).update(
        { id: user.id },
        {
          passwordHash: verification.pendingPasswordHash,
          status: UserStatus.ACTIVE,
          emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
        },
      );
      await this.provisionSelfRegistered(manager, user);
      return user.id;
    });
    return this.signIn(userId, meta);
  }

  // ------------------------------------------------------------ password reset

  /** Always returns void: the response never reveals whether the email has an account. */
  async requestPasswordReset(email: string): Promise<void> {
    const user = await this.dataSource
      .getRepository(UserEntity)
      .findOneBy({ email });
    if (!user || user.status !== UserStatus.ACTIVE) {
      return;
    }
    const token = randomBytes(32).toString('base64url');
    await this.dataSource.getRepository(PasswordResetEntity).save({
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + RESET_TTL_MS),
    });
    const link = new URL(
      '/auth/reset-password',
      this.config.getOrThrow<string>('APP_URL'),
    );
    link.searchParams.set('token', token);
    await this.mail.sendPasswordReset(user.email, link.toString());
  }

  /** Sets a new password from a valid reset token and revokes every existing session. */
  async resetPassword(token: string, password: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const reset = await manager
        .getRepository(PasswordResetEntity)
        .createQueryBuilder('r')
        .setLock('pessimistic_write')
        .where(
          'r.tokenHash = :hash AND r.usedAt IS NULL AND r.expiresAt > now()',
          { hash: hashToken(token) },
        )
        .getOne();
      const user = reset
        ? await manager
            .getRepository(UserEntity)
            .findOneBy({ id: reset.userId })
        : null;
      if (!reset || !user || user.status === UserStatus.DISABLED) {
        throw new BadRequestException(
          'This password reset link is invalid or has expired',
        );
      }
      await manager
        .getRepository(PasswordResetEntity)
        .update({ id: reset.id }, { usedAt: new Date() });
      await manager.getRepository(UserEntity).update(
        { id: user.id },
        {
          passwordHash: generateHash(password),
          status: UserStatus.ACTIVE,
          emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
        },
      );
      // Force a fresh sign-in everywhere after a reset.
      await this.sessions.revokeAllForUser(user.id, manager);
    });
  }

  // ------------------------------------------------------------ sign-in

  async login(
    dto: LoginDto,
    meta: SessionMeta,
  ): Promise<SignedIn | TwoFactorChallenge> {
    const user = await this.dataSource
      .getRepository(UserEntity)
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.email = :email', { email: dto.email })
      .getOne();
    const valid = await validateHash(
      dto.password,
      user?.passwordHash ?? DUMMY_HASH,
    );
    if (
      !user ||
      !user.passwordHash ||
      !valid ||
      user.status !== UserStatus.ACTIVE
    ) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }
    // Password is correct: if the account has SMS 2FA, challenge instead of issuing a session.
    if (user.twoFactorEnabled && user.phone) {
      return this.issueTwoFactorChallenge(user.id, user.phone);
    }
    return this.signIn(user.id, meta);
  }

  /** Completes a 2FA login: validates the challenge token + SMS code, then issues the session. */
  async verifyLoginTwoFactor(
    challengeToken: string,
    code: string,
    meta: SessionMeta,
  ): Promise<SignedIn> {
    const userId = await this.readChallengeToken(challengeToken);
    const user = await this.dataSource
      .getRepository(UserEntity)
      .findOneBy({ id: userId });
    if (!user || user.status !== UserStatus.ACTIVE || !user.phone) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }
    const ok = await this.otp.verify(user.phone, code, TWO_FACTOR_PURPOSE);
    if (!ok) {
      throw new UnauthorizedException('Invalid or expired verification code');
    }
    return this.signIn(user.id, meta);
  }

  // ------------------------------------------------------- 2FA self-service

  /** Sends a setup/confirmation code to the signed-in user's phone. Requires a phone on file. */
  async requestTwoFactorSetup(
    userId: string,
  ): Promise<{ phoneHint: string; expiresInSeconds: number }> {
    const user = await this.dataSource
      .getRepository(UserEntity)
      .findOneBy({ id: userId });
    if (!user) {
      throw new UnauthorizedException();
    }
    if (!user.phone) {
      throw new BadRequestException(
        'Add a phone number to your profile before enabling two-factor sign-in',
      );
    }
    const { expiresInSeconds } = await this.otp.request(
      user.phone,
      TWO_FACTOR_PURPOSE,
    );
    return { phoneHint: maskPhone(user.phone), expiresInSeconds };
  }

  /** Turns 2FA on after confirming the user can receive a code at their phone. */
  async enableTwoFactor(userId: string, code: string): Promise<void> {
    await this.setTwoFactor(userId, code, true);
  }

  /** Turns 2FA off; still requires a current code so a stray session can't silently disable it. */
  async disableTwoFactor(userId: string, code: string): Promise<void> {
    await this.setTwoFactor(userId, code, false);
  }

  private async setTwoFactor(
    userId: string,
    code: string,
    enabled: boolean,
  ): Promise<void> {
    const users = this.dataSource.getRepository(UserEntity);
    const user = await users.findOneBy({ id: userId });
    if (!user) {
      throw new UnauthorizedException();
    }
    if (!user.phone) {
      throw new BadRequestException('No phone number on file');
    }
    const ok = await this.otp.verify(user.phone, code, TWO_FACTOR_PURPOSE);
    if (!ok) {
      throw new BadRequestException('Invalid or expired verification code');
    }
    await users.update({ id: userId }, { twoFactorEnabled: enabled });
  }

  private async issueTwoFactorChallenge(
    userId: string,
    phone: string,
  ): Promise<TwoFactorChallenge> {
    // Text the code; failures are swallowed inside the OTP/SMS layer (never blocks the challenge).
    const { expiresInSeconds } = await this.otp.request(
      phone,
      TWO_FACTOR_PURPOSE,
    );
    const payload: ChallengeTokenPayload = { sub: userId, typ: '2fa' };
    const challengeToken = await this.jwt.signAsync(payload, {
      expiresIn: CHALLENGE_TTL_SECONDS,
    });
    return {
      twoFactorRequired: true,
      challengeToken,
      phoneHint: maskPhone(phone),
      expiresInSeconds,
    };
  }

  private async readChallengeToken(token: string): Promise<string> {
    try {
      const payload = await this.jwt.verifyAsync<ChallengeTokenPayload>(token);
      if (payload.typ !== '2fa' || !payload.sub) {
        throw new Error('wrong token type');
      }
      return payload.sub;
    } catch {
      throw new UnauthorizedException(
        'This login attempt has expired — sign in again',
      );
    }
  }

  /**
   * Changes the signed-in user's password. Google-only accounts (no existing hash) may set one
   * without providing a current password.
   */
  async changePassword(
    userId: string,
    currentPassword: string | undefined,
    newPassword: string,
  ): Promise<void> {
    const users = this.dataSource.getRepository(UserEntity);
    const user = await users.findOne({
      where: { id: userId },
      select: { id: true, passwordHash: true },
    });
    if (!user) throw new UnauthorizedException();
    if (
      user.passwordHash &&
      !(await validateHash(currentPassword, user.passwordHash))
    ) {
      throw new BadRequestException('Current password is incorrect');
    }
    await users.update(
      { id: userId },
      { passwordHash: generateHash(newPassword) },
    );
  }

  async loginWithGoogle(idToken: string, meta: SessionMeta): Promise<SignedIn> {
    const identity = await this.google.verify(idToken);
    if (!identity || !identity.emailVerified) {
      throw new UnauthorizedException('Google sign-in failed');
    }
    const email = identity.email.trim().toLowerCase();
    const userId = await this.dataSource.transaction(async (manager) => {
      const users = manager.getRepository(UserEntity);
      let user =
        (await users.findOneBy({ googleSub: identity.sub })) ??
        (await users.findOneBy({ email }));
      if (user?.status === UserStatus.DISABLED) {
        throw new UnauthorizedException('Google sign-in failed');
      }
      const isNewAccount = !user;
      if (!user) {
        user = users.create({
          email,
          fullName: identity.name?.trim() || email.split('@')[0],
          avatarUrl: identity.picture,
        });
      }
      user.googleSub = identity.sub;
      user.status = UserStatus.ACTIVE;
      user.emailVerifiedAt ??= new Date();
      const saved = await users.save(user);
      // Only provision brand-new Google accounts; an existing user signing in keeps their setup.
      if (isNewAccount) await this.provisionSelfRegistered(manager, saved);
      return saved.id;
    });
    return this.signIn(userId, meta);
  }

  async refresh(
    refreshToken: string | undefined,
    meta: SessionMeta,
  ): Promise<SignedIn> {
    if (!refreshToken) {
      throw new UnauthorizedException();
    }
    const { session, refreshToken: next } = await this.sessions.rotate(
      refreshToken,
      meta,
    );
    const user = await this.userService.findOne({ id: session.userId });
    if (!user || user.status !== UserStatus.ACTIVE) {
      await this.sessions.revoke(session.id);
      throw new UnauthorizedException();
    }
    return {
      response: await this.authResponse(user, session.id),
      refreshToken: next,
    };
  }

  logout(access: AccessContext): Promise<void> {
    return this.sessions.revoke(access.sessionId);
  }

  async me(access: AccessContext): Promise<CurrentUserDto> {
    const user = await this.userService.findOne({ id: access.userId });
    if (!user) {
      throw new UnauthorizedException();
    }
    const linked = await this.dataSource.getRepository(UserEntity).findOne({
      where: { id: access.userId },
      select: { id: true, googleSub: true },
    });
    return new CurrentUserDto(user, access, !!linked?.googleSub);
  }

  /** Self-service profile edit for the signed-in user; returns the refreshed `me` view. */
  async updateProfile(
    access: AccessContext,
    patch: {
      fullName?: string;
      jobTitle?: string | null;
      phone?: string | null;
      avatarUrl?: string | null;
    },
  ): Promise<CurrentUserDto> {
    const changes: Partial<UserEntity> = {};
    if (patch.fullName !== undefined) {
      const name = patch.fullName.trim();
      if (name.length < 2) {
        throw new BadRequestException('Name must be at least 2 characters');
      }
      changes.fullName = name;
    }
    if (patch.jobTitle !== undefined)
      changes.jobTitle = patch.jobTitle?.trim() || null;
    if (patch.phone !== undefined) changes.phone = patch.phone?.trim() || null;
    if (patch.avatarUrl !== undefined)
      changes.avatarUrl = patch.avatarUrl?.trim() || null;
    if (Object.keys(changes).length > 0) {
      await this.dataSource
        .getRepository(UserEntity)
        .update({ id: access.userId }, changes);
    }
    return this.me(access);
  }

  /** Links the signed-in account to a Google identity (from a GIS credential). */
  async linkGoogle(userId: string, idToken: string): Promise<void> {
    const identity = await this.google.verify(idToken);
    if (!identity || !identity.emailVerified) {
      throw new UnauthorizedException('Google sign-in failed');
    }
    const users = this.dataSource.getRepository(UserEntity);
    const other = await users.findOne({
      where: { googleSub: identity.sub },
      select: { id: true },
    });
    if (other && other.id !== userId) {
      throw new ConflictException(
        'That Google account is already linked to another user',
      );
    }
    await users.update({ id: userId }, { googleSub: identity.sub });
  }

  /** Unlinks Google; refused if the account has no password, to avoid a lockout. */
  async unlinkGoogle(userId: string): Promise<void> {
    const users = this.dataSource.getRepository(UserEntity);
    const user = await users.findOne({
      where: { id: userId },
      select: { id: true, passwordHash: true },
    });
    if (!user) throw new UnauthorizedException();
    if (!user.passwordHash) {
      throw new BadRequestException(
        'Set a password before unlinking Google, so you can still sign in',
      );
    }
    await users.update({ id: userId }, { googleSub: null });
  }

  // ------------------------------------------------------------ internals

  private async sendVerification(
    user: UserEntity,
    pendingPasswordHash: string,
  ): Promise<void> {
    const token = randomBytes(32).toString('base64url');
    await this.dataSource.getRepository(EmailVerificationEntity).save({
      userId: user.id,
      tokenHash: hashToken(token),
      pendingPasswordHash,
      expiresAt: new Date(Date.now() + VERIFICATION_TTL_MS),
    });
    const link = new URL(
      '/auth/verify',
      this.config.getOrThrow<string>('APP_URL'),
    );
    link.searchParams.set('token', token);
    await this.mail.sendVerification(user.email, link.toString());
  }

  /** First active account while no super admin exists gets the role (FR-008). Returns whether granted. */
  private async bootstrapSuperAdmin(
    manager: EntityManager,
    userId: string,
  ): Promise<boolean> {
    await lockSuperAdmins(manager);
    const roles = manager.getRepository(UserRoleEntity);
    if (await roles.exists({ where: { role: AppRole.SUPER_ADMIN } })) {
      return false;
    }
    await roles.save(roles.create({ userId, role: AppRole.SUPER_ADMIN }));
    return true;
  }

  /**
   * Provisions a freshly activated account. The very first user becomes super_admin; every other
   * self-registration becomes a `customer` with a linked client record — linking an existing
   * unclaimed client on the same email when one exists, otherwise creating one.
   */
  private async provisionSelfRegistered(
    manager: EntityManager,
    user: UserEntity,
  ): Promise<void> {
    if (await this.bootstrapSuperAdmin(manager, user.id)) {
      return;
    }
    const roles = manager.getRepository(UserRoleEntity);
    if (!(await roles.exists({ where: { userId: user.id } }))) {
      await roles.save(
        roles.create({ userId: user.id, role: AppRole.CUSTOMER }),
      );
    }
    const clients = manager.getRepository(ClientEntity);
    if (await clients.exists({ where: { portalUserId: user.id } })) {
      return;
    }
    const existing = await clients.findOne({
      where: { email: user.email, portalUserId: IsNull() },
    });
    if (existing) {
      await clients.update({ id: existing.id }, { portalUserId: user.id });
    } else {
      await clients.save(
        clients.create({
          name: user.fullName,
          email: user.email,
          status: ClientStatus.ACTIVE,
          portalUserId: user.id,
          createdBy: user.id,
        }),
      );
    }
  }

  private async signIn(userId: string, meta: SessionMeta): Promise<SignedIn> {
    const user = await this.userService.findOne({ id: userId });
    if (!user) {
      throw new UnauthorizedException();
    }
    await this.dataSource
      .getRepository(UserEntity)
      .update({ id: user.id }, { lastSignInAt: new Date() });
    const { session, refreshToken } = await this.sessions.create(user.id, meta);
    return {
      response: await this.authResponse(user, session.id),
      refreshToken,
    };
  }

  private async authResponse(
    user: UserEntity,
    sessionId: string,
  ): Promise<AuthResponseDto> {
    const payload: AccessTokenPayload = { sub: user.id, sid: sessionId };
    const access = await this.accessContextFactory.build(user.id, sessionId);
    return {
      accessToken: await this.jwt.signAsync(payload),
      expiresIn: this.config.getOrThrow<number>('JWT_EXPIRES_IN'),
      user: new CurrentUserDto(user, access),
    };
  }
}

/** Mask all but the last 4 digits of a phone number for display, e.g. `******3456`. */
function maskPhone(phone: string): string {
  const last4 = phone.slice(-4);
  return `${'*'.repeat(Math.max(0, phone.length - 4))}${last4}`;
}
