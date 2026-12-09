import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, Length, Matches } from 'class-validator';

import type { OtpPurpose } from '../entities/otp-code.entity';

const PURPOSES = ['phone_verification', 'login_2fa'] as const;

export class RequestOtpDto {
  @ApiProperty({ example: '0977123456' })
  @IsString()
  phone: string;

  @ApiPropertyOptional({ enum: PURPOSES, default: 'phone_verification' })
  @IsOptional()
  @IsIn(PURPOSES)
  purpose?: OtpPurpose;
}

export class VerifyOtpDto {
  @ApiProperty({ example: '0977123456' })
  @IsString()
  phone: string;

  @ApiProperty({ example: '482913' })
  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/, { message: 'code must be 6 digits' })
  code: string;

  @ApiPropertyOptional({ enum: PURPOSES, default: 'phone_verification' })
  @IsOptional()
  @IsIn(PURPOSES)
  purpose?: OtpPurpose;
}
