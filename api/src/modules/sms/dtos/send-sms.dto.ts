import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

import { SMS_MAX_LENGTH } from '../sms.service';

/** Admin manual / bulk SMS send. */
export class SendSmsDto {
  @ApiProperty({
    description:
      'Recipient phone numbers. Local (0977…) or international (260977…) accepted.',
    example: ['0977123456', '260961234567'],
    type: [String],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(1000)
  @IsString({ each: true })
  to: string[];

  @ApiProperty({ example: 'Hello from Tekrem', maxLength: SMS_MAX_LENGTH })
  @IsString()
  @MinLength(1)
  @MaxLength(SMS_MAX_LENGTH)
  message: string;

  @ApiPropertyOptional({ enum: ['SMS', 'OTP'], default: 'SMS' })
  @IsOptional()
  @IsIn(['SMS', 'OTP'])
  messageType?: 'SMS' | 'OTP';

  @ApiPropertyOptional({
    description:
      'Collapse duplicate recipients (routes via the bulk endpoint).',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  deduplicate?: boolean;

  @ApiPropertyOptional({
    description: 'Future ISO-8601 timestamp to schedule the send.',
    example: '2026-12-25T08:30:00Z',
  })
  @IsOptional()
  @IsString()
  scheduleAt?: string;
}
