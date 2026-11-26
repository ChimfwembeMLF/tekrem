import { Column, Entity } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';
import { EmploymentStatus } from '../../../constants';

/** An employee record (table `employees`). */
@Entity({ name: 'employees' })
export class EmployeeEntity extends AbstractEntity {
  @Column({ type: 'uuid', nullable: true })
  userId: string | null;

  @Column({ type: 'text' })
  employeeNumber: string;

  @Column({ type: 'text' })
  fullName: string;

  @Column({ type: 'text', nullable: true })
  email: string | null;

  @Column({ type: 'text', nullable: true })
  phone: string | null;

  @Column({ type: 'text', nullable: true })
  department: string | null;

  @Column({ type: 'text', nullable: true })
  jobTitle: string | null;

  @Column({
    type: 'enum',
    enum: EmploymentStatus,
    default: EmploymentStatus.ACTIVE,
  })
  employmentStatus: EmploymentStatus;

  @Column({ type: 'date', nullable: true })
  hireDate: string | null;

  @Column({ type: 'numeric', precision: 14, scale: 2, nullable: true })
  salary: string | null;

  @Column({ type: 'uuid', nullable: true })
  managerId: string | null;

  @Column({ type: 'numeric', default: 0 })
  annualLeaveDays: string;
}
