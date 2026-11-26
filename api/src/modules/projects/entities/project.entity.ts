import { Column, Entity } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';
import {
  PriorityLevel,
  ProjectHealth,
  ProjectStatus,
  ProjectType,
} from '../../../constants';

/** A project (table `projects`). */
@Entity({ name: 'projects' })
export class ProjectEntity extends AbstractEntity {
  @Column({ type: 'text' })
  code: string;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'uuid', nullable: true })
  clientId: string | null;

  @Column({ type: 'uuid', nullable: true })
  quoteId: string | null;

  @Column({
    type: 'enum',
    enum: ProjectStatus,
    default: ProjectStatus.PLANNING,
  })
  status: ProjectStatus;

  @Column({ type: 'enum', enum: PriorityLevel, default: PriorityLevel.MEDIUM })
  priority: PriorityLevel;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'date', nullable: true })
  startDate: string | null;

  @Column({ type: 'date', nullable: true })
  dueDate: string | null;

  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    nullable: true,
    default: 0,
  })
  budget: string | null;

  @Column({ type: 'integer', default: 0 })
  progress: number;

  @Column({ type: 'uuid', nullable: true })
  managerId: string | null;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string | null;

  @Column({ type: 'enum', enum: ProjectType, default: ProjectType.SOFTWARE })
  projectType: ProjectType;

  @Column({
    type: 'enum',
    enum: ProjectHealth,
    default: ProjectHealth.ON_TRACK,
  })
  health: ProjectHealth;

  @Column({ type: 'numeric', nullable: true })
  contractValue: string | null;

  @Column({ type: 'numeric', nullable: true })
  plannedHours: string | null;

  @Column({ type: 'text', nullable: true })
  repoUrl: string | null;

  @Column({ type: 'text', nullable: true })
  stagingUrl: string | null;

  @Column({ type: 'text', nullable: true })
  productionUrl: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  archivedAt: Date | null;
}
