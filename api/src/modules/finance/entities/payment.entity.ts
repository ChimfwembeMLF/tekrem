import { Column, CreateDateColumn, Entity } from 'typeorm';

import { BaseIdEntity } from '../../../common/abstract.entity';
import { PaymentMethod } from '../../../constants';

/** A payment against an invoice (table `payments`; no `updated_at`). */
@Entity({ name: 'payments' })
export class PaymentEntity extends BaseIdEntity {
  @Column({ type: 'uuid', nullable: true })
  invoiceId: string | null;

  @Column({ type: 'uuid', nullable: true })
  clientId: string | null;

  @Column({ type: 'numeric', precision: 14, scale: 2 })
  amount: string;

  @Column({
    type: 'enum',
    enum: PaymentMethod,
    default: PaymentMethod.BANK_TRANSFER,
  })
  method: PaymentMethod;

  @Column({ type: 'text', nullable: true })
  reference: string | null;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  paidAt: Date;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  archivedAt: Date | null;
}
