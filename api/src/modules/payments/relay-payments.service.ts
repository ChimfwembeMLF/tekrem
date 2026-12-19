import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import type { AccessContext } from '../../common/access';
import type { WriteContext } from '../../common/crud';
import { PaymentMethod } from '../../constants';
import { InvoiceEntity } from '../finance/entities/invoice.entity';
import { PaymentEntity } from '../finance/entities/payment.entity';
import { InvoicesService } from '../finance/invoices.service';
import { RelayPaymentIntentEntity } from './entities/relay-payment-intent.entity';
import { RelayService } from './relay.service';

/** What the client needs to render a hosted-checkout button / QR. */
export interface PayLink {
  reference: string;
  qrUrl: string | null;
  qrPngBase64?: string;
  amountMinor: number;
  currency: string;
  status: string;
}

interface RelayWebhookEvent {
  event?: string;
  system_id?: string;
  reference?: string;
  invoice_id?: string;
  amount?: number;
  currency?: string;
  transaction_id?: string;
  status?: string;
}

/** Terminal/unpayable Tekrem invoice statuses (no mobile-money collection allowed). */
const UNPAYABLE = new Set(['void', 'draft', 'paid']);

/**
 * Maximum amount collectable in a single mobile-money transaction (ZMW 20,000, the common Zambian
 * mobile-money per-transaction ceiling). A larger invoice balance is paid down across several
 * links: each pay link collects at most this, reconciles, then another link covers the remainder.
 */
const MAX_MOBILE_MONEY_MINOR = 20_000 * 100;

/**
 * Collects Tekrem invoice balances through Relay mobile money: creates a Relay invoice (hosted
 * pay page) for the outstanding balance, and reconciles the Tekrem invoice when Relay reports the
 * payment via the `invoice.paid` webhook.
 */
@Injectable()
export class RelayPaymentsService {
  private readonly logger = new Logger(RelayPaymentsService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly relay: RelayService,
    private readonly invoices: InvoicesService,
    @InjectRepository(InvoiceEntity)
    private readonly invoiceRepo: Repository<InvoiceEntity>,
    @InjectRepository(RelayPaymentIntentEntity)
    private readonly intentRepo: Repository<RelayPaymentIntentEntity>,
  ) {}

  /** Whether mobile-money collection is configured (Relay base URL + key + system id all set). */
  async isMobileMoneyEnabled(): Promise<{ enabled: boolean }> {
    return { enabled: await this.relay.isEnabled() };
  }

  /**
   * The Relay pay-intent behind a recorded payment, for the payment detail page. Matches on the
   * invoice + the Relay transaction id stored as the payment reference (reconcile sets both to the
   * same value). Returns null for payments that did not originate from Relay. Staff-only.
   */
  async intentForPayment(paymentId: string): Promise<{
    id: string;
    relayReference: string;
    relayInvoiceId: string | null;
    transactionId: string | null;
    status: string;
    amountMinor: number;
    currency: string;
    qrUrl: string | null;
    createdAt: Date;
    updatedAt: Date;
  } | null> {
    const payment = await this.dataSource
      .getRepository(PaymentEntity)
      .findOne({ where: { id: paymentId } });
    if (!payment?.invoiceId || !payment.reference) return null;

    const intent = await this.intentRepo.findOne({
      where: {
        invoiceId: payment.invoiceId,
        transactionId: payment.reference,
      },
    });
    if (!intent) return null;

    return {
      id: intent.id,
      relayReference: intent.relayReference,
      relayInvoiceId: intent.relayInvoiceId,
      transactionId: intent.transactionId,
      status: intent.status,
      amountMinor: intent.amountMinor,
      currency: intent.currency,
      qrUrl: intent.qrUrl,
      createdAt: intent.createdAt,
      updatedAt: intent.updatedAt,
    };
  }

  /** Create (or reuse) a mobile-money pay link for an invoice's outstanding balance. */
  async createPayLink(
    access: AccessContext,
    invoiceId: string,
  ): Promise<PayLink> {
    const invoice = await this.loadOwnedInvoice(access, invoiceId);

    if (UNPAYABLE.has(invoice.status)) {
      throw new BadRequestException(
        `Invoice ${invoice.invoiceNumber} is ${invoice.status} and cannot be paid.`,
      );
    }
    const balanceMinor = Math.round(
      (Number(invoice.total) - Number(invoice.amountPaid)) * 100,
    );
    if (balanceMinor <= 0) {
      throw new BadRequestException('This invoice has no outstanding balance.');
    }

    // Cap a single mobile-money collection at the per-transaction ceiling. A larger balance is
    // collected as a partial payment; once it reconciles, a fresh link covers what remains.
    const chargeMinor = Math.min(balanceMinor, MAX_MOBILE_MONEY_MINOR);

    // Reuse an existing open intent for the same charge rather than spawning duplicates.
    const existing = await this.intentRepo.findOne({
      where: { invoiceId, status: 'open', amountMinor: chargeMinor },
      order: { createdAt: 'DESC' },
    });
    if (existing) {
      const live = await this.relay
        .getInvoice(existing.relayReference)
        .catch(() => null);
      if (!live || live.status === 'open') {
        return {
          reference: existing.relayReference,
          qrUrl: existing.qrUrl,
          qrPngBase64: live?.qr_code_png_base64,
          amountMinor: existing.amountMinor,
          currency: existing.currency,
          status: 'open',
        };
      }
      // Relay invoice is no longer open; retire the stale intent and create a fresh one.
      existing.status = live.status;
      await this.intentRepo.save(existing);
    }

    const created = await this.relay.createInvoice({
      amountMinor: chargeMinor,
      currency: invoice.currency,
      description: `Tekrem invoice ${invoice.invoiceNumber}`,
    });

    await this.intentRepo.save(
      this.intentRepo.create({
        invoiceId,
        relayReference: created.reference,
        relayInvoiceId: created.id ?? null,
        amountMinor: chargeMinor,
        currency: invoice.currency,
        qrUrl: created.qr_url ?? null,
        status: 'open',
        createdBy: access.userId || null,
      }),
    );

    return {
      reference: created.reference,
      qrUrl: created.qr_url ?? null,
      qrPngBase64: created.qr_code_png_base64,
      amountMinor: chargeMinor,
      currency: invoice.currency,
      status: 'open',
    };
  }

  /** Latest intent status for an invoice (ownership-checked), or null if none. */
  async getStatus(
    access: AccessContext,
    invoiceId: string,
  ): Promise<{ status: string; reference: string } | null> {
    await this.loadOwnedInvoice(access, invoiceId);
    const intent = await this.intentRepo.findOne({
      where: { invoiceId },
      order: { createdAt: 'DESC' },
    });
    return intent
      ? { status: intent.status, reference: intent.relayReference }
      : null;
  }

  /**
   * Handle a verified Relay webhook. Signature is checked here (over the raw body) before any
   * parsing. Only our own `invoice.paid` events are acted on; everything else is acknowledged and
   * ignored. Idempotent: a reference already marked paid is skipped.
   */
  async handleWebhook(
    rawBody: Buffer,
    signature: string | undefined,
  ): Promise<{ ok: true; processed: boolean }> {
    if (!(await this.relay.verifyWebhookSignature(rawBody, signature))) {
      throw new UnauthorizedException('Invalid webhook signature');
    }

    let event: RelayWebhookEvent;
    try {
      event = JSON.parse(rawBody.toString('utf8')) as RelayWebhookEvent;
    } catch {
      throw new BadRequestException('Malformed webhook body');
    }

    // Events are broadcast to every merchant; only act on our own invoice payments.
    const ourSystemId = await this.relay.systemId();
    if (event.event !== 'invoice.paid' || !event.reference) {
      return { ok: true, processed: false };
    }
    if (ourSystemId && event.system_id && event.system_id !== ourSystemId) {
      return { ok: true, processed: false };
    }

    const processed = await this.recordInvoicePaid(event);
    return { ok: true, processed };
  }

  // --------------------------------------------------------------- internals

  private async recordInvoicePaid(event: RelayWebhookEvent): Promise<boolean> {
    const intent = await this.intentRepo.findOne({
      where: { relayReference: event.reference! },
    });
    if (!intent) {
      // Not one of ours (another merchant's invoice sharing the broadcast).
      return false;
    }
    if (intent.status === 'paid') {
      return false; // already reconciled
    }

    const amount = ((event.amount ?? intent.amountMinor) / 100).toFixed(2);
    const reference = event.transaction_id ?? event.reference!;
    const postCommit: Array<() => void | Promise<void>> = [];

    await this.dataSource.transaction(async (manager) => {
      // Idempotency guard against a retry that slipped past the status check.
      const dupe = await manager.query<{ id: string }[]>(
        `SELECT id FROM payments WHERE invoice_id = $1 AND reference = $2 LIMIT 1`,
        [intent.invoiceId, reference],
      );
      if (dupe.length > 0) {
        return;
      }

      // Stamp the client so the payment is client-linked, matching manually-recorded payments.
      const [inv] = await manager.query<{ client_id: string | null }[]>(
        `SELECT client_id FROM invoices WHERE id = $1 LIMIT 1`,
        [intent.invoiceId],
      );

      const [payment] = await manager.getRepository(PaymentEntity).save([
        manager.getRepository(PaymentEntity).create({
          invoiceId: intent.invoiceId,
          clientId: inv?.client_id ?? null,
          amount,
          method: PaymentMethod.MOBILE_MONEY,
          reference,
          notes: `Relay mobile money (${intent.relayReference})`,
        }),
      ]);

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
      await this.invoices.reconcilePayments(write, intent.invoiceId);

      intent.status = 'paid';
      intent.transactionId = reference;
      await manager.getRepository(RelayPaymentIntentEntity).save(intent);

      this.logger.log(
        `Recorded Relay payment ${payment.id} (${intent.currency} ${amount}) for invoice ${intent.invoiceId}.`,
      );
    });

    for (const cb of postCommit) {
      await cb();
    }
    return true;
  }

  private async loadOwnedInvoice(
    access: AccessContext,
    invoiceId: string,
  ): Promise<InvoiceEntity> {
    const invoice = await this.invoiceRepo.findOne({
      where: { id: invoiceId },
    });
    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }
    const owned =
      access.isStaff ||
      (!!invoice.clientId && access.portalClientIds.includes(invoice.clientId));
    if (!owned) {
      throw new NotFoundException('Invoice not found');
    }
    return invoice;
  }
}
