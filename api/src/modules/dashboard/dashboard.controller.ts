import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';

import type { AccessContext } from '../../common/access';
import { Access, CurrentUser } from '../../decorators';
import { DashboardService } from './dashboard.service';

/** Staff home dashboard: org-wide KPIs, revenue trend, production queue and recent activity. */
@ApiTags('dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('overview')
  @Access('staff')
  @ApiOkResponse({
    description: 'KPIs, revenue series, production queue and recent activity.',
  })
  getOverview(@CurrentUser() user: AccessContext) {
    return this.dashboard.getOverview(user.userId);
  }
}
