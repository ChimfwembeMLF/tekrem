import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

/** The only field a user may change on their own notification is the read flag. */
export class UpdateNotificationDto {
  @ApiProperty()
  @IsBoolean()
  read: boolean;
}

export class UnreadCountDto {
  @ApiProperty()
  count: number;
}
