import { Column, CreateDateColumn, Entity } from 'typeorm';

import { BaseIdEntity } from '../../../common/abstract.entity';

/** A comment on a task (table `task_comments`; no `updated_at`). */
@Entity({ name: 'task_comments' })
export class TaskCommentEntity extends BaseIdEntity {
  @Column({ type: 'uuid' })
  taskId: string;

  @Column({ type: 'text' })
  body: string;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
