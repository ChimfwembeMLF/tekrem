import { Column, CreateDateColumn, Entity } from 'typeorm';

import { BaseIdEntity } from '../../../common/abstract.entity';
import { MovementType } from '../../../constants';

/** A stock movement (table `stock_movements`; no `updated_at`). */
@Entity({ name: 'stock_movements' })
export class StockMovementEntity extends BaseIdEntity {
  @Column({ type: 'uuid' })
  inventoryItemId: string;

  @Column({ type: 'enum', enum: MovementType })
  movementType: MovementType;

  @Column({ type: 'numeric', precision: 14, scale: 2 })
  quantity: string;

  @Column({ type: 'text', nullable: true })
  reference: string | null;

  @Column({ type: 'uuid', nullable: true })
  productionJobId: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
