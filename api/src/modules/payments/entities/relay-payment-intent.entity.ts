import { Column, Entity, Index } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';

/**
 * A request to collect one Tekrem invoice's balance through Relay (mobile money).
 * Maps a Relay invoice (`relayReference`) back to the Tekrem invoice so the paid webhook
 * can be reconciled, and guards against double-crediting via `relayReference` uniqueness.
 */
@Entity({ name: 'relay_payment_intents' })
export class RelayPaymentIntentEntity extends AbstractEntity {
  @Column({ type: 'uuid' })
  invoiceId: string;

  /** Human-readable Relay invoice reference, e.g. `INV_TEK_a1b2c3d4`. */
  @Index({ unique: true })
  @Column({ type: 'text' })
  relayReference: string;

  /** Relay's invoice UUID. */
  @Column({ type: 'text', nullable: true })
  relayInvoiceId: string | null;

  /** Amount requested, in minor units (cents). */
  @Column({ type: 'integer' })
  amountMinor: number;

  @Column({ type: 'text' })
  currency: string;

  /** Hosted checkout URL the customer opens to pay. */
  @Column({ type: 'text', nullable: true })
  qrUrl: string | null;

  /** open | paid | cancelled | expired */
  @Column({ type: 'text', default: 'open' })
  status: string;

  /** Relay transaction id recorded when the invoice is paid. */
  @Column({ type: 'text', nullable: true })
  transactionId: string | null;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string | null;
}
