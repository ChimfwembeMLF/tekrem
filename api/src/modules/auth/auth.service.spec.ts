import { UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';
import type { DataSource } from 'typeorm';

import type { AccessContext, AccessContextFactory } from '../../common/access';
import * as utils from '../../common/utils';
import { AppRole, UserStatus } from '../../constants';
import type { MailService } from '../mail/mail.service';
import type { UserEntity } from '../user/entities/user.entity';
import type { UserService } from '../user/user.service';
import { AuthService } from './auth.service';
import type { GoogleIdTokenVerifier } from './google-id-token.verifier';
import type { SessionsService } from './sessions.service';

const access: AccessContext = {
  userId: 'u1',
  sessionId: 's1',
  roles: [AppRole.FINANCE_OFFICER],
  isStaff: true,
  isAdmin: false,
  portalClientIds: [],
};

const profile = {
  id: 'u1',
  email: 'a@b.c',
  fullName: 'Ada',
  avatarUrl: null,
  jobTitle: 'Accountant',
  status: UserStatus.ACTIVE,
} as UserEntity;

/** Builds the service with only the collaborators a test needs; the rest are inert. */
function service(overrides: {
  loginUser?: (UserEntity & { passwordHash: string | null }) | null;
  findOne?: UserEntity | null;
  google?: GoogleIdTokenVerifier['verify'];
}) {
  const queryBuilder = {
    addSelect: () => queryBuilder,
    where: () => queryBuilder,
    getOne: async () => overrides.loginUser ?? null,
  };
  const dataSource = {
    getRepository: () => ({ createQueryBuilder: () => queryBuilder }),
  } as unknown as DataSource;
  const userService = {
    findOne: jest.fn().mockResolvedValue(overrides.findOne ?? null),
  } as unknown as UserService;
  const google = {
    verify: overrides.google ?? jest.fn().mockResolvedValue(null),
  } as unknown as GoogleIdTokenVerifier;
  return new AuthService(
    dataSource,
    userService,
    {} as SessionsService,
    {} as JwtService,
    {} as ConfigService,
    {} as MailService,
    google,
    {} as AccessContextFactory,
  );
}

describe('AuthService', () => {
  afterEach(() => jest.restoreAllMocks());

  describe('me', () => {
    it('combines the profile with the access context', async () => {
      await expect(service({ findOne: profile }).me(access)).resolves.toEqual({
        id: 'u1',
        email: 'a@b.c',
        fullName: 'Ada',
        avatarUrl: null,
        jobTitle: 'Accountant',
        roles: [AppRole.FINANCE_OFFICER],
        isStaff: true,
        isAdmin: false,
        portalClientIds: [],
      });
    });

    it('rejects when the user no longer exists', async () => {
      await expect(
        service({ findOne: null }).me(access),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  describe('login', () => {
    const meta = { userAgent: null, ip: null };
    const dto = { email: 'x@example.test', password: 'Wr0ng!Password' };

    it('still runs a bcrypt comparison when the email is unknown (no timing leak)', async () => {
      const compare = jest.spyOn(utils, 'validateHash');
      await expect(
        service({ loginUser: null }).login(dto, meta),
      ).rejects.toThrow('Invalid credentials');
      expect(compare).toHaveBeenCalledTimes(1);
      expect(compare.mock.calls[0][1]).toMatch(/^\$2[aby]\$/);
    });

    it.each([
      UserStatus.PENDING_VERIFICATION,
      UserStatus.UNCLAIMED,
      UserStatus.DISABLED,
    ])(
      'rejects a %s account with the generic message even with the right password',
      async (status) => {
        const hash = utils.generateHash(dto.password);
        const user = { ...profile, status, passwordHash: hash };
        await expect(
          service({ loginUser: user }).login(dto, meta),
        ).rejects.toThrow('Invalid credentials');
      },
    );
  });

  describe('loginWithGoogle', () => {
    it('rejects an identity whose email Google has not verified', async () => {
      const verify = jest.fn().mockResolvedValue({
        sub: 'g1',
        email: 'x@example.test',
        emailVerified: false,
        name: null,
        picture: null,
      });
      await expect(
        service({ google: verify }).loginWithGoogle('token', {
          userAgent: null,
          ip: null,
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });
});
