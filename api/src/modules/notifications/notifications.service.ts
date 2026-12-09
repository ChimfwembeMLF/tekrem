import { Injectable } from '@nestjs/common';

import type { WriteContext } from '../../common/crud';
import type { AppRole } from '../../constants';
import { MailService } from '../mail/mail.service';
import { SmsService } from '../sms/sms.service';
import { NotificationEntity } from './entities/notification.entity';
import { NotificationBus } from './notification-bus';

export interface NotificationPayload {
  title: string;
  body?: string | null;
  link?: string | null;
  category?: string;
  /** Also send this notification as an email to each recipient (prefs still apply). */
  email?: boolean;
  /** Also send this notification as an SMS to each recipient with a phone number. */
  sms?: boolean;
}

/**
 * Replaces the `notify_user` / `notify_roles` SQL functions. Notifications are written in the
 * caller's transaction (so they roll back with it) and pushed to live streams after commit.
 */
@Injectable()
export class NotificationsService {
  constructor(
    private readonly bus: NotificationBus,
    private readonly mail: MailService,
    private readonly sms: SmsService,
  ) {}

  async notifyUsers(
    write: WriteContext,
    userIds: readonly (string | null | undefined)[],
    payload: NotificationPayload,
  ): Promise<NotificationEntity[]> {
    const recipients = [...new Set(userIds.filter((id): id is string => !!id))];
    if (recipients.length === 0) {
      return [];
    }
    const category = payload.category ?? 'general';

    // Respect each recipient's per-category preference (absent/true = receive, false = muted).
    const prefRows = await write.manager.query<
      {
        id: string;
        email: string | null;
        phone: string | null;
        notification_prefs: Record<string, boolean> | null;
      }[]
    >(
      `SELECT id, email, phone, notification_prefs FROM users WHERE id = ANY($1::uuid[])`,
      [recipients],
    );
    const muted = new Set(
      prefRows
        .filter((row) => row.notification_prefs?.[category] === false)
        .map((row) => row.id),
    );
    const allowed = recipients.filter((id) => !muted.has(id));
    if (allowed.length === 0) {
      return [];
    }

    const rows = allowed.map((userId) =>
      write.manager.create(NotificationEntity, {
        userId,
        title: payload.title,
        body: payload.body ?? null,
        link: payload.link ?? null,
        category,
        read: false,
      }),
    );
    const saved = await write.manager.save(rows);
    write.afterCommit(() =>
      saved.forEach((notification) => this.bus.publish(notification)),
    );

    // Optional email mirror for events that need to reach people off-app.
    if (payload.email) {
      const emailById = new Map(prefRows.map((r) => [r.id, r.email]));
      write.afterCommit(() => {
        for (const id of allowed) {
          const to = emailById.get(id);
          if (to) {
            void this.mail.sendNotification(to, {
              title: payload.title,
              body: payload.body,
              link: payload.link,
            });
          }
        }
      });
    }

    // Optional SMS mirror: short, link-free text to recipients who have a phone number.
    if (payload.sms) {
      const phoneById = new Map(prefRows.map((r) => [r.id, r.phone]));
      const text = payload.body
        ? `${payload.title}: ${payload.body}`
        : payload.title;
      write.afterCommit(() => {
        for (const id of allowed) {
          const phone = phoneById.get(id);
          if (phone) {
            void this.sms.send(phone, text);
          }
        }
      });
    }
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
