import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { AccessContext } from '../../../common/access';
import { AppRole } from '../../../constants';
import type { UserEntity } from '../../user/entities/user.entity';

/** The signed-in user as returned by /auth/me and in AuthResponse (contracts/auth.md). */
export class CurrentUserDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  fullName: string;

  @ApiPropertyOptional({ nullable: true, type: String })
  avatarUrl: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  jobTitle: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  phone: string | null;

  @ApiProperty({ enum: AppRole, enumName: 'AppRole', isArray: true })
  roles: AppRole[];

  @ApiProperty()
  isStaff: boolean;

  @ApiProperty()
  isAdmin: boolean;

  @ApiProperty({ type: String, isArray: true, format: 'uuid' })
  portalClientIds: string[];

  @ApiProperty()
  googleLinked: boolean;

  @ApiProperty({
    description: 'SMS two-factor is enabled for password sign-in.',
  })
  twoFactorEnabled: boolean;

  constructor(user: UserEntity, access: AccessContext, googleLinked = false) {
    this.id = user.id;
    this.email = user.email;
    this.fullName = user.fullName;
    this.avatarUrl = user.avatarUrl;
    this.jobTitle = user.jobTitle;
    this.phone = user.phone;
    this.roles = access.roles;
    this.isStaff = access.isStaff;
    this.isAdmin = access.isAdmin;
    this.portalClientIds = access.portalClientIds;
    this.googleLinked = googleLinked;
    this.twoFactorEnabled = user.twoFactorEnabled;
  }
}
