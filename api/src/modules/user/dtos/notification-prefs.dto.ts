import { ApiProperty } from '@nestjs/swagger';
import { IsObject } from 'class-validator';

export class NotificationPrefsDto {
  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'boolean' },
    description: 'Category → enabled. Unknown categories are ignored.',
  })
  @IsObject()
  preferences: Record<string, boolean>;
}
