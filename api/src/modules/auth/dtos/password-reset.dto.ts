import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

import { IsAccountEmail, IsPassword } from './credentials';

/** Body of POST /auth/forgot-password. */
export class ForgotPasswordDto {
  @IsAccountEmail()
  email: string;
}

/** Body of POST /auth/reset-password. */
export class ResetPasswordDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  token: string;

  @IsPassword()
  password: string;
}
