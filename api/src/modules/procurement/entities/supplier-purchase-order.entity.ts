import { Column, Entity } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';
import { PoStatus } from '../../../constants';

/** A purchase order to a supplier (table `supplier_purchase_orders`). */
@Entity({ name: 'supplier_purchase_orders' })
export class SupplierPurchaseOrderEntity extends AbstractEntity {
  @Column({ type: 'text' })
  poNumber: string;

  @Column({ type: 'uuid', nullable: true })
  supplierId: string | null;

  @Column({ type: 'enum', enum: PoStatus, default: PoStatus.DRAFT })
  status: PoStatus;

  @Column({ type: 'date', default: () => 'CURRENT_DATE' })
  orderDate: string;

  @Column({ type: 'date', nullable: true })
  expectedDate: string | null;

  @Column({ type: 'text', default: 'ZMW' })
  currency: string;

  @Column({ type: 'numeric', precision: 14, scale: 2, default: 0 })
  total: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  archivedAt: Date | null;
}
