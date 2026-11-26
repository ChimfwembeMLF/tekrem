import { Column, Entity } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';
import { MachineStatus } from '../../../constants';

/** A production machine (table `machines`). */
@Entity({ name: 'machines' })
export class MachineEntity extends AbstractEntity {
  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text', nullable: true })
  model: string | null;

  @Column({ type: 'text', nullable: true })
  machineType: string | null;

  @Column({ type: 'enum', enum: MachineStatus, default: MachineStatus.IDLE })
  status: MachineStatus;

  @Column({ type: 'text', nullable: true })
  location: string | null;

  @Column({ type: 'numeric', precision: 12, scale: 2, nullable: true })
  capacityPerHour: string | null;

  @Column({ type: 'date', nullable: true })
  lastServiceDate: string | null;

  @Column({ type: 'date', nullable: true })
  nextServiceDate: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  archivedAt: Date | null;
}
