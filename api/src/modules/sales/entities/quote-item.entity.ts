import { Column, CreateDateColumn, Entity } from 'typeorm';

import { BaseIdEntity } from '../../../common/abstract.entity';

/** A line item on a quote (table `quote_items`; no `updated_at`). */
@Entity({ name: 'quote_items' })
export class QuoteItemEntity extends BaseIdEntity {
  @Column({ type: 'uuid' })
  quoteId: string;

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
