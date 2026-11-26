import { ApiProperty } from '@nestjs/swagger';

import { CurrentUserDto } from './current-user.dto';

export class AuthResponseDto {
  @ApiProperty()
  accessToken: string;

  @ApiProperty({ description: 'Access-token lifetime in seconds' })
  expiresIn: number;

  @ApiProperty({ type: CurrentUserDto })
  user: CurrentUserDto;
}

export class RegistrationAcceptedDto {
  @ApiProperty({ enum: ['pending_verification'] })
  status: 'pending_verification';
}
