import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { AbstractDto } from '../../../common/dtos/abstract.dto';
import { UserStatus } from '../../../constants';
import type { UserEntity } from '../entities/user.entity';

/** Public profile of a user (the former Supabase `profiles` row). */
export class UserDto extends AbstractDto {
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

  @ApiProperty({ enum: UserStatus, enumName: 'UserStatus' })
  status: UserStatus;

  constructor(entity: UserEntity) {
    super(entity);
    this.email = entity.email;
    this.fullName = entity.fullName;
    this.avatarUrl = entity.avatarUrl;
    this.jobTitle = entity.jobTitle;
    this.phone = entity.phone;
    this.status = entity.status;
  }
}
