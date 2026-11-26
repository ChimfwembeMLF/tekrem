import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';
import { UserEntity } from '../../user/entities/user.entity';

/** A single-use email verification link (data-model.md §1). Only the token's hash is stored. */
@Entity({ name: 'email_verifications' })
export class EmailVerificationEntity extends AbstractEntity {
  @Index('idx_email_verifications_user')
  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'char', length: 64, unique: true })
  tokenHash: string;

  /** Becomes the user's password when the email is verified. */
  @Column({ type: 'text', nullable: true, select: false })
  pendingPasswordHash: string | null;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  usedAt: Date | null;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: UserEntity;
}
