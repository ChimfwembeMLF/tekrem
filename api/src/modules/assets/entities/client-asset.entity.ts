import { Column, Entity } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';

/** An asset owned by a client (table `client_assets`). */
@Entity({ name: 'client_assets' })
export class ClientAssetEntity extends AbstractEntity {
  @Column({ type: 'uuid', nullable: true })
  clientId: string | null;

  /** True for Tekrem-owned (internal) assets; such rows have no `clientId`. */
  @Column({ type: 'boolean', default: false })
  internal: boolean;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text', nullable: true })
  assetType: string | null;

  @Column({ type: 'text', nullable: true })
  serialNumber: string | null;

  @Column({ type: 'text', nullable: true })
  location: string | null;

  @Column({ type: 'date', nullable: true })
  purchaseDate: string | null;

  @Column({ type: 'date', nullable: true })
  warrantyUntil: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  archivedAt: Date | null;
}
