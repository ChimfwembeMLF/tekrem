import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';

import {
  BaseCrudService,
  type ResourcePolicy,
  type WriteContext,
} from '../../common/crud';
import { AppRole, PriorityLevel, TicketStatus } from '../../constants';
import { allocateDocumentNumber } from '../documents/allocate';
import { ClientEntity } from '../crm/entities/client.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { MailService } from '../mail/mail.service';
import { SupportTicketEntity } from './entities/support-ticket.entity';
import type { CreatePublicTicketDto } from './dtos/public-ticket.dto';
import type { EntityManager } from 'typeorm';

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
    private readonly mail: MailService,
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

  /**
   * Anonymous ticket intake for the embeddable widget (no AccessContext, so it bypasses the
   * generic policy path). Matches the submitter's email to an existing client when possible,
   * allocates the ticket number + SLA, and notifies the support leads.
   */
  async createPublic(
    dto: CreatePublicTicketDto,
  ): Promise<{ ticketNumber: string; status: TicketStatus }> {
    const postCommit: Array<() => void | Promise<void>> = [];
    const saved = await this.dataSource.transaction(async (manager) => {
      const client = await manager
        .getRepository(ClientEntity)
        .findOne({ where: { email: dto.email.trim() } });
      const priority = dto.priority ?? PriorityLevel.MEDIUM;
      const ticketNumber = await allocateDocumentNumber(manager, 'ticket');
      const ticket = manager.getRepository(SupportTicketEntity).create({
        ticketNumber,
        clientId: client?.id ?? null,
        subject: dto.subject.trim(),
        description: dto.description?.trim() || null,
        category: dto.category?.trim() || 'general',
        priority,
        status: TicketStatus.OPEN,
        contactName: dto.name.trim(),
        contactEmail: dto.email.trim(),
        source: dto.source?.trim() || 'embed',
        slaDueAt: new Date(Date.now() + SLA_HOURS[priority] * 3_600_000),
      });
      const row = await manager.save(ticket);

      const write: WriteContext = {
        manager,
        access: {
          userId: '',
          sessionId: '',
          roles: [],
          isStaff: false,
          isAdmin: false,
          portalClientIds: [],
        },
        afterCommit: (cb) => postCommit.push(cb),
      };
      await this.notifications.notifyRoles(
        write,
        [AppRole.SUPER_ADMIN, AppRole.MANAGING_DIRECTOR],
        {
          title: `New support request ${row.ticketNumber} (${priority})`,
          body: `${dto.name.trim()} <${dto.email.trim()}>: ${row.subject}`,
          link: '/app/support',
          category: 'support',
        },
      );
      postCommit.push(() =>
        this.mail.sendTicketReceived(dto.email.trim(), {
          ticketNumber: row.ticketNumber,
          subject: row.subject,
          name: dto.name.trim(),
        }),
      );
      return row;
    });
    for (const cb of postCommit) await cb();
    return { ticketNumber: saved.ticketNumber, status: saved.status };
  }

  /** Email to notify the customer: the ticket's own contact, else the linked client's email. */
  private async recipientEmail(
    manager: EntityManager,
    ticket: SupportTicketEntity,
  ): Promise<string | null> {
    if (ticket.contactEmail) return ticket.contactEmail;
    if (ticket.clientId) {
      const client = await manager
        .getRepository(ClientEntity)
        .findOne({ where: { id: ticket.clientId }, select: { email: true } });
      return client?.email ?? null;
    }
    return null;
  }

  /**
   * Read-only status lookup for an anonymous submitter: the reference (ticket number) must match
   * AND the email must match the ticket's contact email or its linked client's email. Any failure
   * returns NotFound so the endpoint never reveals which half was wrong.
   */
  async lookupPublic(
    reference: string,
    email: string,
  ): Promise<{
    ticketNumber: string;
    subject: string;
    status: TicketStatus;
    priority: PriorityLevel;
    createdAt: Date;
    updatedAt: Date;
    resolvedAt: Date | null;
    slaDueAt: Date | null;
  }> {
    const ticket = await this.dataSource
      .getRepository(SupportTicketEntity)
      .findOne({ where: { ticketNumber: reference.trim() } });
    const emailLc = email.trim().toLowerCase();
    let matches = (ticket?.contactEmail ?? '').toLowerCase() === emailLc && emailLc !== '';
    if (ticket && !matches && ticket.clientId) {
      const client = await this.dataSource
        .getRepository(ClientEntity)
        .findOne({ where: { id: ticket.clientId }, select: { email: true } });
      matches = !!client?.email && client.email.toLowerCase() === emailLc;
    }
    if (!ticket || !matches) {
      throw new NotFoundException('No request matches that reference and email');
    }
    return {
      ticketNumber: ticket.ticketNumber,
      subject: ticket.subject,
      status: ticket.status,
      priority: ticket.priority,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
      resolvedAt: ticket.resolvedAt,
      slaDueAt: ticket.slaDueAt,
    };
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

    // Confirm receipt to a customer who raised the ticket themselves (portal self-service).
    if (!write.access.isStaff) {
      const email = await this.recipientEmail(write.manager, created);
      if (email) {
        write.afterCommit(() =>
          this.mail.sendTicketReceived(email, {
            ticketNumber: created.ticketNumber,
            subject: created.subject,
            name: created.contactName,
          }),
        );
      }
    }
  }

  protected async afterUpdate(
    before: SupportTicketEntity,
    after: SupportTicketEntity,
    write: WriteContext,
  ): Promise<void> {
    if (after.assigneeId && before.assigneeId !== after.assigneeId) {
      await this.notifyAssignee(after, write);
    }
    // Tell the customer when their request is resolved/closed.
    if (!RESOLVED.has(before.status) && RESOLVED.has(after.status)) {
      const email = await this.recipientEmail(write.manager, after);
      if (email) {
        write.afterCommit(() =>
          this.mail.sendTicketResolved(email, {
            ticketNumber: after.ticketNumber,
            subject: after.subject,
          }),
        );
      }
    }
  }

  private notifyAssignee(ticket: SupportTicketEntity, write: WriteContext) {
    return this.notifications.notifyUsers(write, [ticket.assigneeId], {
      title: `Ticket assigned: ${ticket.ticketNumber}`,
      body: ticket.subject,
      link: '/app/support',
      category: 'support',
      email: true,
    });
  }
}
