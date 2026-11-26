import { Column, Entity } from 'typeorm';

import { BaseIdEntity } from '../../../common/abstract.entity';

/** A per-employee payroll snapshot line (table `payroll_items`; no timestamps). */
@Entity({ name: 'payroll_items' })
export class PayrollItemEntity extends BaseIdEntity {
  @Column({ type: 'uuid' })
  runId: string;

  @Column({ type: 'uuid' })
  employeeId: string;

  @Column({ type: 'uuid', nullable: true })
  userId: string | null;

  @Column({ type: 'text' })
  employeeName: string;

  @Column({ type: 'numeric', default: 0 })
  basicPay: string;

  @Column({ type: 'numeric', default: 0 })
  allowance: string;

  @Column({ type: 'numeric', default: 0 })
  deductions: string;

  @Column({ type: 'numeric', default: 0 })
  approvedHours: string;

  @Column({ type: 'text', nullable: true })
  adjustmentNote: string | null;

  @Column({ type: 'numeric', default: 0 })
  overtimeHours: string;

  @Column({ type: 'numeric', default: 0 })
  restDayHours: string;

  @Column({ type: 'numeric', default: 0 })
  overtimePay: string;

  @Column({ type: 'numeric', default: 0 })
  grossPay: string;

  @Column({ type: 'numeric', default: 0 })
  paye: string;

  @Column({ type: 'numeric', default: 0 })
  napsaEmployee: string;

  @Column({ type: 'numeric', default: 0 })
  napsaEmployer: string;

  @Column({ type: 'numeric', default: 0 })
  nhimaEmployee: string;

  @Column({ type: 'numeric', default: 0 })
  nhimaEmployer: string;

  @Column({ type: 'numeric', default: 0 })
  netPay: string;
}
