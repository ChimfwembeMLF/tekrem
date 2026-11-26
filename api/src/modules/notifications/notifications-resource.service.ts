import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import type { AccessContext } from '../../common/access';
import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { NotificationEntity } from './entities/notification.entity';

/**
 * notifications: a user reads, marks read and deletes only their own; they are created only by
 * services (resources.md). The generic create/archive endpoints are disabled.
 */
export const NOTIFICATION_POLICY: ResourcePolicy = {
  read: ['owner'],
  create: 'none',
  update: ['owner'],
  remove: ['owner'],
  archive: 'none',
  ownerColumn: 'userId',
};

@Injectable()
export class NotificationsResourceService extends BaseCrudService<NotificationEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: NotificationEntity,
      policy: NOTIFICATION_POLICY,
      searchColumns: ['title'],
    });
  }

  /** Marks one of the caller's notifications read (or unread). 404 if it is not theirs. */
  markRead(
    id: string,
    access: AccessContext,
    read = true,
  ): Promise<NotificationEntity> {
    return this.update(id, { read } as Partial<NotificationEntity>, access);
  }

  /** Marks every unread notification of the caller read; returns how many changed. */
  async markAllRead(access: AccessContext): Promise<{ updated: number }> {
    const result = await this.dataSource
      .createQueryBuilder()
      .update(NotificationEntity)
      .set({ read: true })
      .where('user_id = :userId AND read = false', { userId: access.userId })
      .execute();
    return { updated: result.affected ?? 0 };
  }

  /** How many unread notifications the caller has. */
  async unreadCount(access: AccessContext): Promise<{ count: number }> {
    const count = await this.dataSource
      .getRepository(NotificationEntity)
      .count({ where: { userId: access.userId, read: false } });
    return { count };
  }
}
