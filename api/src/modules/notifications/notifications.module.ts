import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { MailModule } from '../mail/mail.module';
import { NotificationEntity } from './entities/notification.entity';
import { NotificationBus } from './notification-bus';
import { NotificationsController } from './notifications.controller';
import { NotificationsResourceService } from './notifications-resource.service';
import { NotificationsService } from './notifications.service';

/**
 * Global so any domain module can notify inside its own transactions without import cycles.
 * The SSE stream (T113) is added to this module later.
 */
@Global()
@Module({
  imports: [TypeOrmModule.forFeature([NotificationEntity]), MailModule],
  controllers: [NotificationsController],
  providers: [
    NotificationBus,
    NotificationsService,
    NotificationsResourceService,
  ],
  exports: [
    NotificationBus,
    NotificationsService,
    NotificationsResourceService,
  ],
})
export class NotificationsModule {}
