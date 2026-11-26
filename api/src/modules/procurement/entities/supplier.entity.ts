import { Column, Entity } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';

/** A supplier (table `suppliers`). */
@Entity({ name: 'suppliers' })
export class SupplierEntity extends AbstractEntity {
  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text', nullable: true })
  contactName: string | null;

  @Column({ type: 'text', nullable: true })
  email: string | null;

  @Column({ type: 'text', nullable: true })
  phone: string | null;

  @Column({ type: 'text', nullable: true })
  address: string | null;

  @Column({ type: 'text', nullable: true })
  category: string | null;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  archivedAt: Date | null;
}
