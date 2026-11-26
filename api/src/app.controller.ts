import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { PublicRoute } from './decorators';
import { AppService, type HealthStatus } from './app.service';

@ApiTags('health')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  /** Liveness check used by the dev proxy smoke test and deployments. */
  @PublicRoute()
  @Get('health')
  @ApiOkResponse({ description: 'The api is up' })
  health(): HealthStatus {
    return this.appService.health();
  }
}
