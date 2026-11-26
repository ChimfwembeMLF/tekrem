import { Column, CreateDateColumn, Entity, Index } from 'typeorm';

import { BaseIdEntity } from '../../../common/abstract.entity';

/** A message to one user (table `notifications`; it has no `updated_at`). */
@Entity({ name: 'notifications' })
@Index('idx_notifications_user', ['userId', 'read'])
export class NotificationEntity extends BaseIdEntity {
  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'text' })
  title: string;

  @Column({ type: 'text', nullable: true })
  body: string | null;

  @Column({ type: 'text', nullable: true })
  link: string | null;

  @Column({ type: 'text', default: 'general' })
  category: string;

  @Column({ type: 'boolean', default: false })
  read: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
