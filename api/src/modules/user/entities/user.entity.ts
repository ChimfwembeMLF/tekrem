import { Column, Entity, OneToMany } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';
import { UserStatus } from '../../../constants';
import { UserRoleEntity } from './user-role.entity';

/**
 * A person who can sign in, or who is referenced by imported records and has not claimed
 * the account yet (`unclaimed`). Replaces Supabase `auth.users` + `profiles` (data-model §1).
 */
@Entity({ name: 'users' })
export class UserEntity extends AbstractEntity {
  @Column({ type: 'citext', unique: true })
  email: string;

  @Column({ type: 'text' })
  fullName: string;

  @Column({ type: 'text', nullable: true })
  avatarUrl: string | null;

  @Column({ type: 'text', nullable: true })
  jobTitle: string | null;

  @Column({ type: 'text', nullable: true })
  phone: string | null;

  /** bcrypt hash; null for unclaimed and Google-only accounts. Never serialised. */
  @Column({ type: 'text', nullable: true, select: false })
  passwordHash: string | null;

  @Column({ type: 'text', nullable: true, unique: true })
  googleSub: string | null;

  @Column({
    type: 'enum',
    enum: UserStatus,
    enumName: 'user_status',
    default: UserStatus.PENDING_VERIFICATION,
  })
  status: UserStatus;

  @Column({ type: 'timestamptz', nullable: true })
  emailVerifiedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  lastSignInAt: Date | null;

  /** Per-category in-app notification toggles, e.g. `{ finance: false }`. Absent = enabled. */
  @Column({ type: 'jsonb', default: () => "'{}'::jsonb" })
  notificationPrefs: Record<string, boolean>;

  /** When true, password sign-in additionally requires an SMS OTP. Requires `phone` to be set. */
  @Column({ type: 'boolean', default: false })
  twoFactorEnabled: boolean;

  @OneToMany(() => UserRoleEntity, (userRole) => userRole.user)
  roles?: UserRoleEntity[];
}
