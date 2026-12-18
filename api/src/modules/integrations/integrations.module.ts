import { Module } from '@nestjs/common';

import { AiModule } from '../ai/ai.module';
import { IntegrationsController } from './integrations.controller';

@Module({
  imports: [AiModule],
  controllers: [IntegrationsController],
})
export class IntegrationsModule {}
