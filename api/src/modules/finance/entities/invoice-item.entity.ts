import { Column, CreateDateColumn, Entity } from 'typeorm';

import { BaseIdEntity } from '../../../common/abstract.entity';

/** A line item on an invoice (table `invoice_items`; no `updated_at`). */
@Entity({ name: 'invoice_items' })
export class InvoiceItemEntity extends BaseIdEntity {
  @Column({ type: 'uuid' })
  invoiceId: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'numeric', precision: 12, scale: 2, default: 1 })
  quantity: string;

  @Column({ type: 'text', nullable: true, default: 'pcs' })
  unit: string | null;

  @Column({ type: 'numeric', precision: 14, scale: 2, default: 0 })
  unitPrice: string;

  @Column({ type: 'numeric', precision: 14, scale: 2, default: 0 })
  lineTotal: string;

  @Column({ type: 'integer', default: 0 })
  position: number;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
