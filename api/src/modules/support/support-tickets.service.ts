import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import {
  BaseCrudService,
  type ResourcePolicy,
  type WriteContext,
} from '../../common/crud';
import { AppRole, PriorityLevel } from '../../constants';
import { NotificationsService } from '../notifications/notifications.service';
import { SupportTicketEntity } from './entities/support-ticket.entity';

/**
 * support-tickets: staff see all; a portal customer sees and raises tickets only for their own
 * clients (`createdBy = me` is set by the server). Portal create scoping is tested in US4.
 */
export const SUPPORT_TICKET_POLICY: ResourcePolicy = {
  read: ['staff', 'portal'],
  create: ['staff', 'portal'],
  update: ['staff'],
  remove: ['staff'],
  archive: ['staff'],
  portalColumn: 'clientId',
};

const SLA_HOURS: Record<PriorityLevel, number> = {
  [PriorityLevel.URGENT]: 4,
  [PriorityLevel.HIGH]: 8,
  [PriorityLevel.MEDIUM]: 24,
  [PriorityLevel.LOW]: 72,
};
const RESOLVED = new Set(['resolved', 'closed']);

@Injectable()
export class SupportTicketsService extends BaseCrudService<SupportTicketEntity> {
  constructor(
    dataSource: DataSource,
    private readonly notifications: NotificationsService,
  ) {
    super(dataSource, {
      entity: SupportTicketEntity,
      policy: SUPPORT_TICKET_POLICY,
      searchColumns: ['ticketNumber', 'subject'],
      documentNumber: { type: 'ticket', field: 'ticketNumber' },
      includes: {
        client: {
          foreignKey: 'clientId',
          table: 'clients',
          labelColumn: 'name',
        },
      },
    });
  }

  // trg_ticket_sla (insert): set the deadline from priority and stamp resolution.
  protected async beforeCreate(
    values: Partial<SupportTicketEntity>,
  ): Promise<void> {
    if (!values.slaDueAt) {
      const hours = SLA_HOURS[values.priority ?? PriorityLevel.MEDIUM];
      values.slaDueAt = new Date(Date.now() + hours * 3600_000);
    }
    if (values.status && RESOLVED.has(values.status) && !values.resolvedAt) {
      values.resolvedAt = new Date();
    }
  }

  // trg_ticket_sla (update): stamp resolution time when the ticket is resolved/closed.
  protected async beforeUpdate(
    before: SupportTicketEntity,
    changes: Partial<SupportTicketEntity>,
  ): Promise<void> {
    const nextStatus = changes.status ?? before.status;
    if (
      RESOLVED.has(nextStatus) &&
      !(changes.resolvedAt ?? before.resolvedAt)
    ) {
      changes.resolvedAt = new Date();
    }
  }

  // trg_ticket_notify
  protected async afterCreate(
    created: SupportTicketEntity,
    write: WriteContext,
  ): Promise<void> {
    await this.notifications.notifyRoles(
      write,
      [AppRole.SUPER_ADMIN, AppRole.MANAGING_DIRECTOR],
      {
        title: `New ticket ${created.ticketNumber} (${created.priority})`,
        body: created.subject,
        link: '/app/support',
        category: 'support',
      },
    );
    await this.notifyAssignee(created, write);
  }

  protected async afterUpdate(
    before: SupportTicketEntity,
    after: SupportTicketEntity,
    write: WriteContext,
  ): Promise<void> {
    if (after.assigneeId && before.assigneeId !== after.assigneeId) {
      await this.notifyAssignee(after, write);
    }
  }

  private notifyAssignee(ticket: SupportTicketEntity, write: WriteContext) {
    return this.notifications.notifyUsers(write, [ticket.assigneeId], {
      title: `Ticket assigned: ${ticket.ticketNumber}`,
      body: ticket.subject,
      link: '/app/support',
      category: 'support',
    });
  }
}
