import { Column, Entity } from 'typeorm';

import { BaseIdEntity } from '../../../common/abstract.entity';

/** A weekly timesheet submission (table `hr_weeks`; no created/updated timestamps). */
@Entity({ name: 'hr_weeks' })
export class HrWeekEntity extends BaseIdEntity {
  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'date' })
  weekStart: string;

  /** 'draft' | 'submitted' | 'approved' | 'returned' */
  @Column({ type: 'text', default: 'draft' })
  status: string;

  @Column({ type: 'text', nullable: true })
  note: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  submittedAt: Date | null;

  @Column({ type: 'uuid', nullable: true })
  reviewedBy: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  reviewedAt: Date | null;
}
