import { Column, CreateDateColumn, Entity } from 'typeorm';

import { BaseIdEntity } from '../../../common/abstract.entity';

/** A monthly payroll run (table `payroll_runs`; no `updated_at`). */
@Entity({ name: 'payroll_runs' })
export class PayrollRunEntity extends BaseIdEntity {
  @Column({ type: 'date' })
  period: string;

  /** 'draft' | 'approved' | 'paid' */
  @Column({ type: 'text', default: 'draft' })
  status: string;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string | null;

  @Column({ type: 'uuid', nullable: true })
  approvedBy: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  approvedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  paidAt: Date | null;

  @Column({ type: 'text', nullable: true })
  paymentReference: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
