import { Column, Entity } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';
import { TaskStatus } from '../../../constants';

/** A design brief (table `design_briefs`). */
@Entity({ name: 'design_briefs' })
export class DesignBriefEntity extends AbstractEntity {
  @Column({ type: 'uuid', nullable: true })
  projectId: string | null;

  @Column({ type: 'uuid', nullable: true })
  clientId: string | null;

  @Column({ type: 'text' })
  title: string;

  @Column({ type: 'text', nullable: true })
  objective: string | null;

  @Column({ type: 'text', nullable: true })
  deliverables: string | null;

  @Column({ type: 'text', nullable: true })
  brandGuidelines: string | null;

  @Column({ type: 'text', nullable: true })
  dimensions: string | null;

  @Column({ type: 'text', nullable: true })
  colourProfile: string | null;

  @Column({ type: 'date', nullable: true })
  dueDate: string | null;

  @Column({ type: 'uuid', nullable: true })
  designerId: string | null;

  @Column({ type: 'enum', enum: TaskStatus, default: TaskStatus.TODO })
  status: TaskStatus;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  archivedAt: Date | null;
}
