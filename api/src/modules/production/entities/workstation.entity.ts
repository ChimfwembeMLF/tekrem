import { Column, Entity } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';

/** A production workstation (table `workstations`). */
@Entity({ name: 'workstations' })
export class WorkstationEntity extends AbstractEntity {
  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text', default: 'prepress' })
  stage: string;

  @Column({ type: 'uuid', nullable: true })
  machineId: string | null;

  @Column({ type: 'uuid', nullable: true })
  operatorId: string | null;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  archivedAt: Date | null;
}
