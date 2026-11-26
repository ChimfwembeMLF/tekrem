import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

import { UserStatus } from '../../../constants';

/** Only these two transitions are an admin decision; the others come from sign-up. */
export const ADMIN_SETTABLE_STATUSES = [
  UserStatus.ACTIVE,
  UserStatus.DISABLED,
] as const;

export class SetStatusDto {
  @ApiProperty({ enum: ADMIN_SETTABLE_STATUSES })
  @IsIn(ADMIN_SETTABLE_STATUSES)
  status: (typeof ADMIN_SETTABLE_STATUSES)[number];
}
