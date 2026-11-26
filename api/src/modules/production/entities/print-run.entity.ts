import { Column, Entity } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';

/** A press run on a production job (table `print_runs`). */
@Entity({ name: 'print_runs' })
export class PrintRunEntity extends AbstractEntity {
  @Column({ type: 'uuid' })
  productionJobId: string;

  @Column({ type: 'uuid', nullable: true })
  machineId: string | null;

  @Column({ type: 'uuid', nullable: true })
  operatorId: string | null;

  @Column({ type: 'integer', default: 0 })
  sheetsPlanned: number;

  @Column({ type: 'integer', default: 0 })
  sheetsPrinted: number;

  @Column({ type: 'integer', default: 0 })
  wasteSheets: number;

  @Column({ type: 'timestamptz', nullable: true })
  startedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  endedAt: Date | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  archivedAt: Date | null;
}
