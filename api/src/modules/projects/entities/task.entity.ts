import { Column, Entity } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';
import { IssueType, PriorityLevel } from '../../../constants';

/** A task / work item (table `tasks`). */
@Entity({ name: 'tasks' })
export class TaskEntity extends AbstractEntity {
  @Column({ type: 'uuid', nullable: true })
  projectId: string | null;

  @Column({ type: 'text' })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  // Free-form to allow user-defined board columns (e.g. uat, prod). The special
  // value 'backlog' is reserved for the backlog view; other values are column keys.
  @Column({ type: 'text', default: 'todo' })
  status: string;

  @Column({ type: 'enum', enum: PriorityLevel, default: PriorityLevel.MEDIUM })
  priority: PriorityLevel;

  @Column({ type: 'uuid', nullable: true })
  assigneeId: string | null;

  @Column({ type: 'date', nullable: true })
  dueDate: string | null;

  @Column({ type: 'numeric', precision: 8, scale: 2, nullable: true })
  estimatedHours: string | null;

  @Column({
    type: 'numeric',
    precision: 8,
    scale: 2,
    nullable: true,
    default: 0,
  })
  loggedHours: string | null;

  @Column({ type: 'integer', default: 0 })
  position: number;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string | null;

  @Column({ type: 'uuid', nullable: true })
  phaseId: string | null;

  @Column({ type: 'uuid', nullable: true })
  epicId: string | null;

  @Column({ type: 'uuid', nullable: true })
  sprintId: string | null;

  @Column({ type: 'uuid', nullable: true })
  releaseId: string | null;

  @Column({ type: 'enum', enum: IssueType, default: IssueType.TASK })
  issueType: IssueType;

  @Column({ type: 'integer', nullable: true })
  storyPoints: number | null;

  @Column({ type: 'text', array: true, default: () => "'{}'::text[]" })
  labels: string[];

  @Column({ type: 'timestamptz', nullable: true })
  archivedAt: Date | null;
}
