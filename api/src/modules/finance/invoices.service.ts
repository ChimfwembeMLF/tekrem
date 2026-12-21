import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { AppRole, InvoiceStatus, QuoteStatus } from '../../constants';
import { allocateDocumentNumber } from '../documents/allocate';
import type { AccessContext } from '../../common/access';
import { NotificationsService } from '../notifications/notifications.service';
import { MailService } from '../mail/mail.service';
import { SmsService } from '../sms/sms.service';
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
    private readonly sms: SmsService,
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
      const { email, phone } = await this.clientContact(
        write.manager,
        after.clientId,
      );
      const due = after.dueDate ? String(after.dueDate).slice(0, 10) : null;
      if (email) {
        write.afterCommit(() =>
          this.mail.sendInvoiceIssued(email, {
            invoiceNumber: after.invoiceNumber,
            amount: `${after.currency} ${after.total}`,
            dueDate: due,
          }),
        );
      }
      if (phone) {
        const dueText = due ? `, due ${due}` : '';
        write.afterCommit(() => {
          void this.sms.send(
            phone,
            `Tekrem: Invoice ${after.invoiceNumber} for ${after.currency} ${after.total} is ready${dueText}. See your portal.`,
          );
        });
      }
    }
  }

  /**
   * Flags invoices whose due date has passed as `overdue` and notifies finance + emails the
   * client — once, on the transition (already-overdue invoices are skipped, so no daily spam).
   * Safe to run on a schedule or on demand.
   */
  async runOverdueSweep(): Promise<{ flagged: number }> {
    const postCommit: Array<() => void | Promise<void>> = [];
    const flagged = await this.dataSource.transaction(async (manager) => {
      const rows = await manager.query<
        {
          id: string;
          invoice_number: string;
          currency: string;
          total: string;
          amount_paid: string;
          due_date: string;
          client_id: string | null;
        }[]
      >(
        `UPDATE invoices SET status = 'overdue'
           WHERE status IN ('sent', 'partial')
             AND due_date IS NOT NULL
             AND due_date < current_date
         RETURNING id, invoice_number, currency, total, amount_paid, due_date, client_id`,
      );
      if (rows.length === 0) return 0;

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
      for (const r of rows) {
        const balance = (Number(r.total) - Number(r.amount_paid)).toFixed(2);
        const due = String(r.due_date).slice(0, 10);
        await this.notifications.notifyRoles(write, INVOICE_STATUS_ROLES, {
          title: `Invoice ${r.invoice_number} is overdue`,
          body: `Balance ${r.currency} ${balance} · was due ${due}`,
          link: `/app/finance/invoices/${r.id}`,
          category: 'finance',
        });
        if (r.client_id) {
          const { email, phone } = await this.clientContact(
            manager,
            r.client_id,
          );
          if (email) {
            postCommit.push(() =>
              this.mail.sendInvoiceOverdue(email, {
                invoiceNumber: r.invoice_number,
                amount: `${r.currency} ${r.total}`,
                dueDate: due,
                balance: `${r.currency} ${balance}`,
              }),
            );
          }
          if (phone) {
            postCommit.push(() => {
              void this.sms.send(
                phone,
                `Tekrem: Invoice ${r.invoice_number} is overdue. Balance ${r.currency} ${balance}, was due ${due}. Please settle.`,
              );
            });
          }
        }
      }
      return rows.length;
    });
    for (const cb of postCommit) await cb();
    return { flagged };
  }

  private async clientContact(
    manager: EntityManager,
    clientId: string,
  ): Promise<{ email: string | null; phone: string | null }> {
    const rows = await manager.query<
      { email: string | null; phone: string | null }[]
    >(`SELECT email, phone FROM clients WHERE id = $1`, [clientId]);
    return { email: rows[0]?.email ?? null, phone: rows[0]?.phone ?? null };
  }

  /**
   * Create a draft invoice from an accepted quotation: copies the client, currency, tax rate,
   * discount, notes and every line item, links it back via `quoteId`, and rolls up the totals.
   * Idempotent — if an invoice already exists for the quote, it is returned unchanged so a
   * double-click (or a retry) never produces two invoices for one quote.
   */
  async createFromQuote(
    access: AccessContext,
    quoteId: string,
  ): Promise<InvoiceEntity> {
    return this.inTransaction(access, async (write) => {
      const m = write.manager;
      const [quote] = await m.query<
        {
          client_id: string | null;
          status: string;
          currency: string;
          tax_rate: string;
          discount: string;
          notes: string | null;
        }[]
      >(
        `SELECT client_id, status, currency, tax_rate, discount, notes
           FROM quotes WHERE id = $1 LIMIT 1`,
        [quoteId],
      );
      if (!quote) {
        throw new NotFoundException('Quotation not found');
      }
      if (quote.status !== QuoteStatus.ACCEPTED) {
        throw new BadRequestException(
          'Only an accepted quotation can be converted to an invoice',
        );
      }

      const repo = m.getRepository(InvoiceEntity);
      const existing = await repo.findOne({ where: { quoteId } });
      if (existing) {
        return existing;
      }

      // Due date = issue date + the organization's payment terms (default 14 days).
      const [org] = await m.query<{ payment_terms_days: number }[]>(
        `SELECT payment_terms_days FROM organizations ORDER BY created_at ASC LIMIT 1`,
      );
      const termsDays = org?.payment_terms_days ?? 14;

      const invoiceNumber = await allocateDocumentNumber(m, 'invoice');
      const [created] = await m.query<{ id: string }[]>(
        `INSERT INTO invoices
           (invoice_number, client_id, quote_id, status, issue_date, due_date,
            currency, tax_rate, discount, notes, created_by)
         VALUES ($1, $2, $3, 'draft', CURRENT_DATE,
                 CURRENT_DATE + ($9 * INTERVAL '1 day'),
                 $4, $5, $6, $7, $8)
         RETURNING id`,
        [
          invoiceNumber,
          quote.client_id,
          quoteId,
          quote.currency,
          quote.tax_rate,
          quote.discount,
          quote.notes,
          access.userId || null,
          termsDays,
        ],
      );
      await m.query(
        `INSERT INTO invoice_items
           (invoice_id, description, quantity, unit, unit_price, line_total, position)
         SELECT $1, description, quantity, unit, unit_price, line_total, position
           FROM quote_items WHERE quote_id = $2`,
        [created.id, quoteId],
      );
      await this.recalculateTotals(m, created.id);
      return repo.findOneByOrFail({ id: created.id });
    });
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
        const { email, phone } = await this.clientContact(
          write.manager,
          after.client_id,
        );
        if (email) {
          write.afterCommit(() =>
            this.mail.sendInvoicePaid(email, {
              invoiceNumber: after.invoice_number,
              amount: `${after.currency} ${after.total}`,
            }),
          );
        }
        if (phone) {
          write.afterCommit(() => {
            void this.sms.send(
              phone,
              `Tekrem: Payment received for invoice ${after.invoice_number} (${after.currency} ${after.total}). Thank you!`,
            );
          });
        }
      }
    }
  }
}
