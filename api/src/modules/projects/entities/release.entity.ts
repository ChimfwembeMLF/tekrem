import { Column, Entity } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';
import { ReleaseStatus } from '../../../constants';

/** A release (table `releases`). */
@Entity({ name: 'releases' })
export class ReleaseEntity extends AbstractEntity {
  @Column({ type: 'uuid' })
  projectId: string;

  @Column({ type: 'text' })
  version: string;

  @Column({ type: 'text', nullable: true })
  name: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'date', nullable: true })
  releaseDate: string | null;

  @Column({ type: 'enum', enum: ReleaseStatus, default: ReleaseStatus.PLANNED })
  status: ReleaseStatus;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string | null;
}
