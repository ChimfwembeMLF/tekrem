import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AccessContextFactory } from '../../common/access';
import { MailModule } from '../mail/mail.module';
import { UserModule } from '../user/user.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { EmailVerificationEntity } from './entities/email-verification.entity';
import { PasswordResetEntity } from './entities/password-reset.entity';
import { GoogleIdTokenVerifier } from './google-id-token.verifier';
import { SessionsModule } from './sessions.module';
import { JwtStrategy } from './strategies/jwt-strategy';

@Module({
  imports: [
    UserModule,
    MailModule,
    SessionsModule,
    TypeOrmModule.forFeature([EmailVerificationEntity, PasswordResetEntity]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: config.getOrThrow<number>('JWT_EXPIRES_IN') },
      }),
    }),
    // 5 attempts per minute per IP + email on credential endpoints (AuthThrottlerGuard).
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 5 }]),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    GoogleIdTokenVerifier,
    JwtStrategy,
    AccessContextFactory,
  ],
  exports: [AccessContextFactory, PassportModule, JwtModule],
})
export class AuthModule {}
