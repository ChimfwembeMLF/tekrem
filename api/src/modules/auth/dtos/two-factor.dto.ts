import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Length, Matches } from 'class-validator';

/** Returned by /auth/login when the account has SMS 2FA enabled: finish at /auth/login/2fa. */
export class TwoFactorChallengeDto {
  @ApiProperty({ enum: [true] })
  twoFactorRequired: true;

  @ApiProperty({
    description:
      'Short-lived token identifying this login attempt; send it back to verify.',
  })
  challengeToken: string;

  @ApiProperty({ description: 'Masked destination, e.g. "******3456".' })
  phoneHint: string;

  @ApiProperty({ description: 'Seconds until the code expires.' })
  expiresInSeconds: number;
}

export class VerifyTwoFactorDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  challengeToken: string;

  @ApiProperty({ example: '482913' })
  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/, { message: 'code must be 6 digits' })
  code: string;
}

/** Body for enabling or disabling 2FA: the code sent by /auth/2fa/request-setup. */
export class TwoFactorCodeDto {
  @ApiProperty({ example: '482913' })
  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/, { message: 'code must be 6 digits' })
  code: string;
}
