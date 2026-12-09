import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { PublicRoute } from '../../decorators';
import { RequestOtpDto, VerifyOtpDto } from './dtos/otp.dto';
import { OtpService } from './otp.service';

/**
 * SMS OTP request/verify. Public because OTP is inherently pre-authentication (phone verification
 * and login 2FA). Abuse is bounded by the per-phone cooldown and hourly cap in {@link OtpService}.
 */
@ApiTags('otp')
@Controller('auth/otp')
export class OtpController {
  constructor(private readonly otp: OtpService) {}

  /** Send a one-time code by SMS. Never returns the code. */
  @Post('request')
  @PublicRoute()
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({
    schema: { properties: { expiresInSeconds: { type: 'number' } } },
  })
  async request(@Body() dto: RequestOtpDto) {
    const { expiresInSeconds } = await this.otp.request(dto.phone, dto.purpose);
    return { expiresInSeconds };
  }

  /** Verify a code. Returns `{ verified: boolean }` without revealing why it failed. */
  @Post('verify')
  @PublicRoute()
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ schema: { properties: { verified: { type: 'boolean' } } } })
  async verify(@Body() dto: VerifyOtpDto) {
    const verified = await this.otp.verify(dto.phone, dto.code, dto.purpose);
    return { verified };
  }
}
