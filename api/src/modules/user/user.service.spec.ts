import { ForbiddenException } from '@nestjs/common';
import type { DataSource, Repository } from 'typeorm';

import type { AccessContext } from '../../common/access';
import { AppRole } from '../../constants';
import type { SessionsService } from '../auth/sessions.service';
import type { UserEntity } from './entities/user.entity';
import { UserService } from './user.service';

function serviceWith(roles: AppRole[] = [AppRole.DRIVER]) {
  const users = {
    findOneBy: jest.fn().mockResolvedValue({ id: 'u1' }),
  } as unknown as Repository<UserEntity>;
  const dataSource = {
    getRepository: () => ({
      find: jest.fn().mockResolvedValue(roles.map((role) => ({ role }))),
    }),
  } as unknown as DataSource;
  return new UserService(users, dataSource, {} as SessionsService);
}

const caller = (roles: AppRole[]): AccessContext => ({
  userId: 'me',
  sessionId: 's',
  roles,
  isStaff: roles.some((role) => role !== AppRole.CUSTOMER),
  isAdmin: roles.includes(AppRole.SUPER_ADMIN),
  portalClientIds: [],
});

describe('UserService.getRoles (former user_roles SELECT policies)', () => {
  it('lets anyone read their own roles', async () => {
    await expect(serviceWith().getRoles('me', caller([]))).resolves.toEqual({
      roles: [AppRole.DRIVER],
    });
  });

  it('lets a super admin read anyone’s roles', async () => {
    await expect(
      serviceWith().getRoles('other', caller([AppRole.SUPER_ADMIN])),
    ).resolves.toEqual({ roles: [AppRole.DRIVER] });
  });

  it.each([[[AppRole.MANAGING_DIRECTOR]], [[AppRole.FINANCE_OFFICER]], [[]]])(
    'forbids %j from reading someone else’s roles',
    async (roles) => {
      await expect(
        serviceWith().getRoles('other', caller(roles)),
      ).rejects.toBeInstanceOf(ForbiddenException);
    },
  );
});
