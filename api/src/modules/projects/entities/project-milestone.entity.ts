import { Column, Entity } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';

/** A milestone of a project (table `project_milestones`). */
@Entity({ name: 'project_milestones' })
export class ProjectMilestoneEntity extends AbstractEntity {
  @Column({ type: 'uuid' })
  projectId: string;

  @Column({ type: 'uuid', nullable: true })
  phaseId: string | null;

  @Column({ type: 'text' })
  title: string;

  @Column({ type: 'date', nullable: true })
  dueDate: string | null;

  @Column({ type: 'boolean', default: false })
  completed: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  completedAt: Date | null;

  @Column({ type: 'numeric', nullable: true })
  billingAmount: string | null;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string | null;
}
