import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { IntegrationSettingEntity } from './integration-setting.entity';
import { IntegrationSettingsService } from './integration-settings.service';

/**
 * Global so SMS, mail, AI and auth can resolve integration config without import cycles,
 * mirroring {@link SmsModule} / {@link NotificationsModule}.
 */
@Global()
@Module({
  imports: [TypeOrmModule.forFeature([IntegrationSettingEntity])],
  providers: [IntegrationSettingsService],
  exports: [IntegrationSettingsService],
})
export class IntegrationSettingsModule {}
