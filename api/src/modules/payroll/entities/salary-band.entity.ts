import { Column, Entity } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';

/** A salary grade band (table `salary_bands`). */
@Entity({ name: 'salary_bands' })
export class SalaryBandEntity extends AbstractEntity {
  @Column({ type: 'text' })
  grade: string;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'numeric' })
  minSalary: string;

  @Column({ type: 'numeric' })
  maxSalary: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  archivedAt: Date | null;
}
