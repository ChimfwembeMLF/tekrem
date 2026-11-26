import { Injectable } from '@nestjs/common';

import type { WriteContext } from '../../common/crud';
import type { AppRole } from '../../constants';
import { NotificationEntity } from './entities/notification.entity';
import { NotificationBus } from './notification-bus';

export interface NotificationPayload {
  title: string;
  body?: string | null;
  link?: string | null;
  category?: string;
}

/**
 * Replaces the `notify_user` / `notify_roles` SQL functions. Notifications are written in the
 * caller's transaction (so they roll back with it) and pushed to live streams after commit.
 */
@Injectable()
export class NotificationsService {
  constructor(private readonly bus: NotificationBus) {}

  async notifyUsers(
    write: WriteContext,
    userIds: readonly (string | null | undefined)[],
    payload: NotificationPayload,
  ): Promise<NotificationEntity[]> {
    const recipients = [...new Set(userIds.filter((id): id is string => !!id))];
    if (recipients.length === 0) {
      return [];
    }
    const rows = recipients.map((userId) =>
      write.manager.create(NotificationEntity, {
        userId,
        title: payload.title,
        body: payload.body ?? null,
        link: payload.link ?? null,
        category: payload.category ?? 'general',
        read: false,
      }),
    );
    const saved = await write.manager.save(rows);
    write.afterCommit(() =>
      saved.forEach((notification) => this.bus.publish(notification)),
    );
    return saved;
  }

  async notifyRoles(
    write: WriteContext,
    roles: readonly AppRole[],
    payload: NotificationPayload,
  ): Promise<NotificationEntity[]> {
    const holders = await write.manager.query<{ user_id: string }[]>(
      'SELECT DISTINCT user_id FROM user_roles WHERE role = ANY($1::app_role[]) ORDER BY user_id',
      [roles],
    );
    return this.notifyUsers(
      write,
      holders.map((row) => row.user_id),
      payload,
    );
  }
}
