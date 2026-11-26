import { Column, Entity } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';

/** A recurring maintenance schedule (table `maintenance_schedules`). */
@Entity({ name: 'maintenance_schedules' })
export class MaintenanceScheduleEntity extends AbstractEntity {
  @Column({ type: 'uuid', nullable: true })
  clientId: string | null;

  @Column({ type: 'uuid', nullable: true })
  assetId: string | null;

  @Column({ type: 'text' })
  title: string;

  @Column({ type: 'text', default: 'monthly' })
  frequency: string;

  @Column({ type: 'date', nullable: true })
  nextDue: string | null;

  @Column({ type: 'date', nullable: true })
  lastDone: string | null;

  @Column({ type: 'uuid', nullable: true })
  assigneeId: string | null;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  archivedAt: Date | null;
}
