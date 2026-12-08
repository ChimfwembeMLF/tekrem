import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { AppRole, InvoiceStatus } from '../../constants';
import type { AccessContext } from '../../common/access';
import { NotificationsService } from '../notifications/notifications.service';
import { MailService } from '../mail/mail.service';
import type { WriteContext } from '../../common/crud';
import { InvoiceEntity } from './entities/invoice.entity';
import { InvoiceItemEntity } from './entities/invoice-item.entity';
import { PaymentEntity } from './entities/payment.entity';

/** invoices: staff see all; a portal customer sees their own clients' invoices (resources.md). */
export const INVOICE_POLICY: ResourcePolicy = {
  read: ['staff', 'portal'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: ['staff'],
  portalColumn: 'clientId',
};

/** Roles notified when an invoice's status changes (trg_notify_invoice_status). */
const INVOICE_STATUS_ROLES = [
  AppRole.SUPER_ADMIN,
  AppRole.MANAGING_DIRECTOR,
  AppRole.FINANCE_OFFICER,
  AppRole.SALES_EXECUTIVE,
];

@Injectable()
export class InvoicesService extends BaseCrudService<InvoiceEntity> {
  constructor(
    dataSource: DataSource,
    private readonly notifications: NotificationsService,
    private readonly mail: MailService,
  ) {
    super(dataSource, {
      entity: InvoiceEntity,
      policy: INVOICE_POLICY,
      searchColumns: ['invoiceNumber'],
      documentNumber: { type: 'invoice', field: 'invoiceNumber' },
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
   * Ports `recalc_invoice_totals`: subtotal from the items, then tax and total from the
   * invoice's own rate and discount. Runs inside the caller's transaction.
   */
  // Email the client when an invoice is issued to them (status set to "sent").
  protected async afterUpdate(
    before: InvoiceEntity,
    after: InvoiceEntity,
    write: WriteContext,
  ): Promise<void> {
    if (
      before.status !== after.status &&
      after.status === InvoiceStatus.SENT &&
      after.clientId
    ) {
      const email = await this.clientEmail(write.manager, after.clientId);
      if (email) {
        const due = after.dueDate ? String(after.dueDate).slice(0, 10) : null;
        write.afterCommit(() =>
          this.mail.sendInvoiceIssued(email, {
            invoiceNumber: after.invoiceNumber,
            amount: `${after.currency} ${after.total}`,
            dueDate: due,
          }),
        );
      }
    }
  }

  private async clientEmail(
    manager: EntityManager,
    clientId: string,
  ): Promise<string | null> {
    const rows = await manager.query<{ email: string | null }[]>(
      `SELECT email FROM clients WHERE id = $1`,
      [clientId],
    );
    return rows[0]?.email ?? null;
  }

  /** Portal detail: a customer's invoice with its line items and payment history. */
  async portalDetail(
    access: AccessContext,
    id: string,
  ): Promise<{
    invoice: InvoiceEntity;
    items: InvoiceItemEntity[];
    payments: PaymentEntity[];
  }> {
    const invoice = await this.dataSource
      .getRepository(InvoiceEntity)
      .findOne({ where: { id } });
    if (
      !invoice ||
      !invoice.clientId ||
      !access.portalClientIds.includes(invoice.clientId)
    ) {
      throw new NotFoundException('Invoice not found');
    }
    const items = await this.dataSource
      .getRepository(InvoiceItemEntity)
      .find({ where: { invoiceId: id }, order: { position: 'ASC' } });
    const payments = await this.dataSource
      .getRepository(PaymentEntity)
      .find({ where: { invoiceId: id }, order: { paidAt: 'DESC' } });
    return { invoice, items, payments };
  }

  async recalculateTotals(
    manager: EntityManager,
    invoiceId: string,
  ): Promise<void> {
    await manager.query(
      `UPDATE invoices i SET
         subtotal = x.sub,
         tax_amount = round((x.sub - i.discount) * i.tax_rate / 100.0, 2),
         total = round((x.sub - i.discount) + (x.sub - i.discount) * i.tax_rate / 100.0, 2)
       FROM (SELECT COALESCE(sum(line_total), 0) AS sub FROM invoice_items WHERE invoice_id = $1) x
       WHERE i.id = $1`,
      [invoiceId],
    );
  }

  /**
   * Ports `reconcile_invoice_payments`: recompute `amountPaid` and the derived status
   * (paid/partial/overdue) exactly as the SQL CASE did, then emit the status notification
   * (trg_notify_invoice_status) when the status actually changed.
   */
  async reconcilePayments(
    write: WriteContext,
    invoiceId: string,
  ): Promise<void> {
    const before = await write.manager.query<{ status: string }[]>(
      `SELECT status FROM invoices WHERE id = $1`,
      [invoiceId],
    );
    if (before.length === 0) {
      return;
    }
    await write.manager.query(
      `UPDATE invoices SET
         amount_paid = p.paid,
         status = CASE
           WHEN status IN ('void', 'draft') THEN status
           WHEN p.paid >= total AND total > 0 THEN 'paid'::invoice_status
           WHEN p.paid > 0 THEN 'partial'::invoice_status
           WHEN due_date IS NOT NULL AND due_date < current_date THEN 'overdue'::invoice_status
           ELSE status END
       FROM (SELECT COALESCE(sum(amount), 0) AS paid FROM payments WHERE invoice_id = $1) p
       WHERE id = $1`,
      [invoiceId],
    );
    const [after] = await write.manager.query<
      {
        invoice_number: string;
        currency: string;
        total: string;
        amount_paid: string;
        status: string;
        client_id: string | null;
      }[]
    >(
      `SELECT invoice_number, currency, total, amount_paid, status, client_id FROM invoices WHERE id = $1`,
      [invoiceId],
    );
    if (after && after.status !== before[0].status) {
      await this.notifications.notifyRoles(write, INVOICE_STATUS_ROLES, {
        title: `Invoice ${after.invoice_number} is ${after.status.replace(
          /_/g,
          ' ',
        )}`,
        body: `Total ${after.currency} ${after.total} · paid ${after.amount_paid}`,
        link: `/app/finance/invoices/${invoiceId}`,
        category: 'finance',
      });
      // Receipt to the client once the invoice is fully paid.
      if (after.status === InvoiceStatus.PAID && after.client_id) {
        const email = await this.clientEmail(write.manager, after.client_id);
        if (email) {
          write.afterCommit(() =>
            this.mail.sendInvoicePaid(email, {
              invoiceNumber: after.invoice_number,
              amount: `${after.currency} ${after.total}`,
            }),
          );
        }
      }
    }
  }
}
