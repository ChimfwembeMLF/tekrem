import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

import type { PayeBand } from '../calc/paye';

/** Single-row payroll configuration (table `payroll_settings`; boolean PK, always `true`). */
@Entity({ name: 'payroll_settings' })
export class PayrollSettingsEntity {
  @PrimaryColumn({ type: 'boolean', default: true })
  id: boolean;

  @Column({ type: 'numeric', default: 48 })
  overtimeAfterHours: string;

  @Column({ type: 'numeric', default: 1.5 })
  overtimeRate: string;

  @Column({ type: 'numeric', default: 2 })
  restDayRate: string;

  @Column({ type: 'text', nullable: true })
  bankAccountName: string | null;

  @Column({ type: 'numeric', nullable: true })
  openingBankBalance: string | null;

  @Column({ type: 'date', nullable: true })
  openingBalanceDate: string | null;

  @Column({ type: 'uuid', nullable: true })
  updatedBy: string | null;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @Column({ type: 'numeric', default: 5 })
  napsaRate: string;

  @Column({ type: 'numeric', default: 28920.3 })
  napsaCeiling: string;

  @Column({ type: 'numeric', default: 1 })
  nhimaRate: string;

  @Column({ type: 'numeric', default: 40 })
  standardWeekHours: string;

  @Column({ type: 'jsonb' })
  payeBands: PayeBand[];
}
