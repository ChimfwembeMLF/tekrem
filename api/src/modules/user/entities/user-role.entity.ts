import { Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';
import { AppRole } from '../../../constants';
import { UserEntity } from './user.entity';

@Entity({ name: 'user_roles' })
@Unique('user_roles_user_id_role_key', ['userId', 'role'])
export class UserRoleEntity extends AbstractEntity {
  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'enum', enum: AppRole, enumName: 'app_role' })
  role: AppRole;

  @ManyToOne(() => UserEntity, (user) => user.roles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: UserEntity;
}
