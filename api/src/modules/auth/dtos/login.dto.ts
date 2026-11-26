import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

import { IsAccountEmail } from './credentials';

export class LoginDto {
  @IsAccountEmail()
  email: string;

  /** Not length-checked here: wrong passwords must get the generic 401, not a 400 hint. */
  @ApiProperty({ format: 'password' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  password: string;
}
