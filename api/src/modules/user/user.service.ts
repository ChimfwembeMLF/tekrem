import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, FindOptionsWhere, Repository } from 'typeorm';

import type { AccessContext } from '../../common/access';
import { PageMetaDto, PageOptionsDto } from '../../common/dtos';
import { AppRole, UserStatus } from '../../constants';
import { SessionsService } from '../auth/sessions.service';
import type { RolesDto } from './dtos/roles.dto';
import type { SetStatusDto } from './dtos/set-status.dto';
import type { UpdateMeDto } from './dtos/update-me.dto';
import { UserRoleEntity } from './entities/user-role.entity';
import { UserEntity } from './entities/user.entity';
import { activeSuperAdminIds, lockSuperAdmins } from './super-admin.lock';

const LAST_SUPER_ADMIN = 'At least one active super administrator is required';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
    private readonly dataSource: DataSource,
    private readonly sessions: SessionsService,
  ) {}

  findOne(where: FindOptionsWhere<UserEntity>): Promise<UserEntity | null> {
    return this.users.findOneBy(where);
  }

  async list(
    pageOptions: PageOptionsDto,
  ): Promise<{ data: UserEntity[]; meta: PageMetaDto }> {
    const [data, itemCount] = await this.users.findAndCount({
      order: { fullName: pageOptions.order ?? 'ASC', id: 'ASC' },
      skip: pageOptions.skip,
      take: pageOptions.take,
    });
    return {
      data,
      meta: new PageMetaDto({ itemCount, pageOptionsDto: pageOptions }),
    };
  }

  async updateMe(userId: string, changes: UpdateMeDto): Promise<UserEntity> {
    await this.users.update({ id: userId }, changes);
    return this.existing(userId);
  }

  async getNotificationPrefs(userId: string): Promise<Record<string, boolean>> {
    const user = await this.users.findOneByOrFail({ id: userId });
    return user.notificationPrefs ?? {};
  }

  async setNotificationPrefs(
    userId: string,
    prefs: Record<string, boolean>,
  ): Promise<Record<string, boolean>> {
    await this.users.update({ id: userId }, { notificationPrefs: prefs });
    return prefs;
  }

  /** A user's roles: their own, or anyone's for a super admin (former user_roles policies). */
  async getRoles(targetId: string, access: AccessContext): Promise<RolesDto> {
    const isSuperAdmin = access.roles.includes(AppRole.SUPER_ADMIN);
    if (targetId !== access.userId && !isSuperAdmin) {
      throw new ForbiddenException('You can only view your own roles');
    }
    await this.existing(targetId);
    return { roles: await this.rolesOf(targetId) };
  }

  /** Replaces the whole role set. Super admins only (enforced by the controller). */
  async setRoles(targetId: string, roles: AppRole[]): Promise<RolesDto> {
    await this.existing(targetId);
    await this.dataSource.transaction(async (manager) => {
      await lockSuperAdmins(manager);
      if (!roles.includes(AppRole.SUPER_ADMIN)) {
        const holders = await activeSuperAdminIds(manager);
        if (holders.length === 1 && holders[0] === targetId) {
          throw new ConflictException(LAST_SUPER_ADMIN);
        }
      }
      const repository = manager.getRepository(UserRoleEntity);
      await repository.delete({ userId: targetId });
      if (roles.length > 0) {
        await repository.save(
          roles.map((role) => repository.create({ userId: targetId, role })),
        );
      }
    });
    return { roles: await this.rolesOf(targetId) };
  }

  /** Enables or disables an account; disabling signs it out everywhere. */
  async setStatus(
    targetId: string,
    { status }: SetStatusDto,
  ): Promise<UserEntity> {
    await this.existing(targetId);
    await this.dataSource.transaction(async (manager) => {
      await lockSuperAdmins(manager);
      if (status === UserStatus.DISABLED) {
        const holders = await activeSuperAdminIds(manager);
        if (holders.length === 1 && holders[0] === targetId) {
          throw new ConflictException(LAST_SUPER_ADMIN);
        }
      }
      await manager
        .getRepository(UserEntity)
        .update({ id: targetId }, { status });
      if (status === UserStatus.DISABLED) {
        await this.sessions.revokeAllForUser(targetId, manager);
      }
    });
    return this.existing(targetId);
  }

  private async existing(id: string): Promise<UserEntity> {
    const user = await this.users.findOneBy({ id });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  private async rolesOf(userId: string): Promise<AppRole[]> {
    const rows = await this.dataSource
      .getRepository(UserRoleEntity)
      .find({ where: { userId }, order: { role: 'ASC' } });
    return rows.map((row) => row.role);
  }
}
