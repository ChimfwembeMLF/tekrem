import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { OtpCodeEntity } from './entities/otp-code.entity';
import { OtpController } from './otp.controller';
import { OtpService } from './otp.service';
import { SmsController } from './sms.controller';
import { SmsService } from './sms.service';

/**
 * Global so any domain module can send SMS inside its own flows without import cycles,
 * mirroring {@link NotificationsModule}. {@link MailModule} is imported explicitly elsewhere,
 * but SMS is needed broadly (notifications, invoices, auth), so it is shared globally.
 */
@Global()
@Module({
  imports: [TypeOrmModule.forFeature([OtpCodeEntity])],
  controllers: [SmsController, OtpController],
  providers: [SmsService, OtpService],
  exports: [SmsService, OtpService],
})
export class SmsModule {}
