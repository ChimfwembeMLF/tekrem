import { Column, Entity } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';

/** A stocked item (table `inventory_items`). */
@Entity({ name: 'inventory_items' })
export class InventoryItemEntity extends AbstractEntity {
  @Column({ type: 'text' })
  sku: string;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text', nullable: true })
  category: string | null;

  @Column({ type: 'text', default: 'pcs' })
  unit: string;

  @Column({ type: 'numeric', precision: 14, scale: 2, default: 0 })
  quantity: string;

  @Column({ type: 'numeric', precision: 14, scale: 2, default: 0 })
  reorderLevel: string;

  @Column({ type: 'numeric', precision: 14, scale: 2, default: 0 })
  unitCost: string;

  @Column({ type: 'text', nullable: true })
  location: string | null;

  @Column({ type: 'uuid', nullable: true })
  supplierId: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  archivedAt: Date | null;
}
