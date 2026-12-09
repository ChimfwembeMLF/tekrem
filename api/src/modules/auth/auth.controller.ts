import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiAcceptedResponse,
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Request, Response } from 'express';

import type { AccessContext } from '../../common/access';
import { CurrentUser, PublicRoute } from '../../decorators';
import { AuthThrottlerGuard } from '../../guards';
import {
  AuthService,
  isTwoFactorChallenge,
  type SignedIn,
} from './auth.service';
import {
  AuthResponseDto,
  RegistrationAcceptedDto,
} from './dtos/auth-response.dto';
import { CurrentUserDto } from './dtos/current-user.dto';
import { LoginDto } from './dtos/login.dto';
import {
  TwoFactorChallengeDto,
  TwoFactorCodeDto,
  VerifyTwoFactorDto,
} from './dtos/two-factor.dto';
import { ForgotPasswordDto, ResetPasswordDto } from './dtos/password-reset.dto';
import { RegisterDto } from './dtos/register.dto';
import {
  GoogleLoginDto,
  ResendVerificationDto,
  VerifyEmailDto,
} from './dtos/token.dto';
import { SessionsService, type SessionMeta } from './sessions.service';
import { ChangePasswordDto } from './dtos/change-password.dto';
import { UpdateProfileDto } from './dtos/update-profile.dto';

/** The refresh token lives only in this HttpOnly cookie (research R3). */
export const REFRESH_COOKIE = 'rt';
const REFRESH_COOKIE_PATH = '/api/v1/auth';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
    private readonly sessions: SessionsService,
  ) {}

  @PublicRoute()
  @UseGuards(AuthThrottlerGuard)
  @Post('register')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiAcceptedResponse({ type: RegistrationAcceptedDto })
  @ApiTooManyRequestsResponse()
  async register(@Body() dto: RegisterDto): Promise<RegistrationAcceptedDto> {
    await this.auth.register(dto);
    return { status: 'pending_verification' };
  }

  @PublicRoute()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: AuthResponseDto })
  async verifyEmail(
    @Body() dto: VerifyEmailDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto> {
    return this.issue(
      res,
      await this.auth.verifyEmail(dto.token, this.meta(req)),
    );
  }

  @PublicRoute()
  @UseGuards(AuthThrottlerGuard)
  @Post('resend-verification')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiAcceptedResponse()
  async resendVerification(@Body() dto: ResendVerificationDto): Promise<void> {
    await this.auth.resendVerification(dto.email);
  }

  @PublicRoute()
  @UseGuards(AuthThrottlerGuard)
  @Post('forgot-password')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiAcceptedResponse()
  @ApiTooManyRequestsResponse()
  async forgotPassword(@Body() dto: ForgotPasswordDto): Promise<void> {
    await this.auth.requestPasswordReset(dto.email);
  }

  @PublicRoute()
  @UseGuards(AuthThrottlerGuard)
  @Post('reset-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  async resetPassword(@Body() dto: ResetPasswordDto): Promise<void> {
    await this.auth.resetPassword(dto.token, dto.password);
  }

  @PublicRoute()
  @UseGuards(AuthThrottlerGuard)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiOkResponse({
    type: TwoFactorChallengeDto,
    description:
      'Returned instead when the account has SMS two-factor enabled.',
  })
  @ApiTooManyRequestsResponse()
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto | TwoFactorChallengeDto> {
    const result = await this.auth.login(dto, this.meta(req));
    // 2FA accounts get a challenge, not a session — no refresh cookie is set yet.
    if (isTwoFactorChallenge(result)) {
      return result;
    }
    return this.issue(res, result);
  }

  @PublicRoute()
  @UseGuards(AuthThrottlerGuard)
  @Post('login/2fa')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiTooManyRequestsResponse()
  async verifyTwoFactor(
    @Body() dto: VerifyTwoFactorDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto> {
    return this.issue(
      res,
      await this.auth.verifyLoginTwoFactor(
        dto.challengeToken,
        dto.code,
        this.meta(req),
      ),
    );
  }

  @Post('2fa/request-setup')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOkResponse({
    schema: {
      properties: {
        phoneHint: { type: 'string' },
        expiresInSeconds: { type: 'number' },
      },
    },
  })
  requestTwoFactorSetup(@CurrentUser() user: AccessContext) {
    return this.auth.requestTwoFactorSetup(user.userId);
  }

  @Post('2fa/enable')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiNoContentResponse()
  async enableTwoFactor(
    @CurrentUser() user: AccessContext,
    @Body() dto: TwoFactorCodeDto,
  ): Promise<void> {
    await this.auth.enableTwoFactor(user.userId, dto.code);
  }

  @Post('2fa/disable')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiNoContentResponse()
  async disableTwoFactor(
    @CurrentUser() user: AccessContext,
    @Body() dto: TwoFactorCodeDto,
  ): Promise<void> {
    await this.auth.disableTwoFactor(user.userId, dto.code);
  }

  @PublicRoute()
  @UseGuards(AuthThrottlerGuard)
  // No email in the body, so this is per IP: allow a whole office to sign in at once.
  // Brute force is not a concern because Google signs the token.
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Post('google')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: AuthResponseDto })
  async google(
    @Body() dto: GoogleLoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto> {
    return this.issue(
      res,
      await this.auth.loginWithGoogle(dto.idToken, this.meta(req)),
    );
  }

  @PublicRoute()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: AuthResponseDto })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto> {
    const token = (req.cookies as Record<string, string | undefined>)?.[
      REFRESH_COOKIE
    ];
    try {
      return this.issue(res, await this.auth.refresh(token, this.meta(req)));
    } catch (error) {
      res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
      throw error;
    }
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiNoContentResponse()
  async logout(
    @CurrentUser() user: AccessContext,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.auth.logout(user);
    res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOkResponse({ type: CurrentUserDto })
  me(@CurrentUser() user: AccessContext): Promise<CurrentUserDto> {
    return this.auth.me(user);
  }

  @Patch('me')
  @ApiBearerAuth()
  @ApiOkResponse({ type: CurrentUserDto })
  updateMe(
    @CurrentUser() user: AccessContext,
    @Body() dto: UpdateProfileDto,
  ): Promise<CurrentUserDto> {
    return this.auth.updateProfile(user, dto);
  }

  @Post('change-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiNoContentResponse()
  async changePassword(
    @CurrentUser() user: AccessContext,
    @Body() dto: ChangePasswordDto,
  ): Promise<void> {
    await this.auth.changePassword(
      user.userId,
      dto.currentPassword,
      dto.newPassword,
    );
  }

  @Get('sessions')
  @ApiBearerAuth()
  async listSessions(@CurrentUser() user: AccessContext) {
    const rows = await this.sessions.listActive(user.userId);
    return rows.map((s) => ({
      id: s.id,
      userAgent: s.userAgent,
      ip: s.ip,
      createdAt: s.createdAt,
      lastUsedAt: s.updatedAt,
    }));
  }

  @Post('link-google')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiNoContentResponse()
  async linkGoogle(
    @CurrentUser() user: AccessContext,
    @Body() dto: GoogleLoginDto,
  ): Promise<void> {
    await this.auth.linkGoogle(user.userId, dto.idToken);
  }

  @Post('unlink-google')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiNoContentResponse()
  async unlinkGoogle(@CurrentUser() user: AccessContext): Promise<void> {
    await this.auth.unlinkGoogle(user.userId);
  }

  @Post('sessions/revoke-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiNoContentResponse()
  async revokeAllSessions(
    @CurrentUser() user: AccessContext,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.sessions.revokeAllForUser(user.userId);
    res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
  }

  private issue(res: Response, signedIn: SignedIn): AuthResponseDto {
    const days = this.config.getOrThrow<number>('REFRESH_TTL_DAYS');
    res.cookie(REFRESH_COOKIE, signedIn.refreshToken, {
      ...this.cookieOptions(),
      maxAge: days * 86_400_000,
    });
    return signedIn.response;
  }

  private cookieOptions(): CookieOptions {
    const env = this.config.get<string>('NODE_ENV');
    return {
      httpOnly: true,
      // Plain http on localhost in development and tests; always Secure elsewhere.
      secure: env !== 'development' && env !== 'test',
      sameSite: 'lax',
      path: REFRESH_COOKIE_PATH,
    };
  }

  private meta(req: Request): SessionMeta {
    return { userAgent: req.headers['user-agent'] ?? null, ip: req.ip ?? null };
  }
}
