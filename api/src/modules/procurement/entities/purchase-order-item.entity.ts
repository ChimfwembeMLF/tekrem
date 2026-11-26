import { Column, CreateDateColumn, Entity } from 'typeorm';

import { BaseIdEntity } from '../../../common/abstract.entity';

/** A line item on a purchase order (table `purchase_order_items`; no `updated_at`). */
@Entity({ name: 'purchase_order_items' })
export class PurchaseOrderItemEntity extends BaseIdEntity {
  @Column({ type: 'uuid' })
  purchaseOrderId: string;

  @Column({ type: 'uuid', nullable: true })
  inventoryItemId: string | null;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'numeric', precision: 12, scale: 2, default: 1 })
  quantity: string;

  @Column({ type: 'numeric', precision: 14, scale: 2, default: 0 })
  unitCost: string;

  @Column({ type: 'numeric', precision: 14, scale: 2, default: 0 })
  lineTotal: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
