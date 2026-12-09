import type { EntityManager } from 'typeorm';

import type { WriteContext } from '../../common/crud';
import { AppRole } from '../../constants';
import { NotificationBus } from './notification-bus';
import { NotificationEntity } from './entities/notification.entity';
import { NotificationsService } from './notifications.service';

function writeContext(roleHolders: string[] = []) {
  const saved: NotificationEntity[] = [];
  const callbacks: (() => void | Promise<void>)[] = [];
  const manager = {
    create: (_entity: unknown, values: Partial<NotificationEntity>) =>
      Object.assign(new NotificationEntity(), values),
    save: jest.fn(async (rows: NotificationEntity[]) => {
      rows.forEach((row, index) =>
        Object.assign(row, { id: `n${saved.length + index}` }),
      );
      saved.push(...rows);
      return rows;
    }),
    query: jest.fn(async () => roleHolders.map((user_id) => ({ user_id }))),
  } as unknown as EntityManager;
  const write: WriteContext = {
    manager,
    access: {} as WriteContext['access'],
    afterCommit: (callback) => callbacks.push(callback),
  };
  return { write, saved, callbacks, manager };
}

const payload = {
  title: 'Task assigned: Logo',
  body: 'Due Friday',
  link: '/app/tasks',
  category: 'task',
};

describe('NotificationsService (former notify_user / notify_roles)', () => {
  let bus: NotificationBus;
  let service: NotificationsService;
  beforeEach(() => {
    bus = new NotificationBus();
    const mail = { sendNotification: async () => {} } as unknown as import('../mail/mail.service').MailService;
    const sms = { send: async () => ({}) } as unknown as import('../sms/sms.service').SmsService;
    service = new NotificationsService(bus, mail, sms);
  });

  it('inserts one unread notification per user inside the caller transaction', async () => {
    const { write, saved } = writeContext();
    await service.notifyUsers(write, ['u1', 'u2'], payload);
    expect(
      saved.map((n) => [n.userId, n.title, n.body, n.link, n.category, n.read]),
    ).toEqual([
      ['u1', payload.title, payload.body, payload.link, 'task', false],
      ['u2', payload.title, payload.body, payload.link, 'task', false],
    ]);
  });

  it('skips null recipients and de-duplicates (notify_user returns on NULL)', async () => {
    const { write, saved } = writeContext();
    await service.notifyUsers(write, [null, 'u1', undefined, 'u1'], payload);
    expect(saved.map((n) => n.userId)).toEqual(['u1']);
  });

  it('writes nothing when there are no recipients', async () => {
    const { write, manager } = writeContext();
    await service.notifyUsers(write, [null], payload);
    expect(manager.save).not.toHaveBeenCalled();
  });

  it('defaults the category to general', async () => {
    const { write, saved } = writeContext();
    await service.notifyUsers(write, ['u1'], { title: 't' });
    expect(saved[0]).toMatchObject({
      category: 'general',
      body: null,
      link: null,
    });
  });

  it('notifies every distinct holder of the given roles', async () => {
    const { write, saved, manager } = writeContext(['u1', 'u2']);
    await service.notifyRoles(
      write,
      [AppRole.SUPER_ADMIN, AppRole.FINANCE_OFFICER],
      payload,
    );
    expect(manager.query).toHaveBeenCalledWith(
      expect.stringContaining('DISTINCT user_id'),
      [[AppRole.SUPER_ADMIN, AppRole.FINANCE_OFFICER]],
    );
    expect(saved.map((n) => n.userId)).toEqual(['u1', 'u2']);
  });

  it('publishes to the bus only after commit', async () => {
    const { write, callbacks } = writeContext();
    const received: string[] = [];
    bus.events$.subscribe((n) => received.push(n.userId));
    await service.notifyUsers(write, ['u1'], payload);
    expect(received).toEqual([]);
    for (const callback of callbacks) await callback();
    expect(received).toEqual(['u1']);
  });
});
