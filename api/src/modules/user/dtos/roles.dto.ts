import { ApiProperty } from '@nestjs/swagger';
import { ArrayUnique, IsArray, IsEnum } from 'class-validator';

import { AppRole } from '../../../constants';

/** Body of PUT /users/:id/roles: the complete new set of roles. */
export class SetRolesDto {
  @ApiProperty({ enum: AppRole, enumName: 'AppRole', isArray: true })
  @IsArray()
  @ArrayUnique()
  @IsEnum(AppRole, { each: true })
  roles: AppRole[];
}

export class RolesDto {
  @ApiProperty({ enum: AppRole, enumName: 'AppRole', isArray: true })
  roles: AppRole[];
}
