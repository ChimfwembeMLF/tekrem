import { Column, CreateDateColumn, Entity } from 'typeorm';

import { BaseIdEntity } from '../../../common/abstract.entity';

/** A finance ledger entry (table `finance_ledger`; written only by services, read-only via API). */
@Entity({ name: 'finance_ledger' })
export class FinanceLedgerEntryEntity extends BaseIdEntity {
  @Column({ type: 'date', default: () => 'CURRENT_DATE' })
  entryDate: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'numeric' })
  amount: string;

  /** 'salary' | 'statutory' | 'manual' (CHECK constraint). */
  @Column({ type: 'text' })
  kind: string;

  /** 'posted' | 'due' (CHECK constraint). */
  @Column({ type: 'text', default: 'posted' })
  status: string;

  @Column({ type: 'uuid', nullable: true })
  payrollRunId: string | null;

  @Column({ type: 'uuid', nullable: true })
  employeeId: string | null;

  @Column({ type: 'text', nullable: true })
  reference: string | null;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  postedAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
