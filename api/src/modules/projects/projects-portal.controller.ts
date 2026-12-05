import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import type { AccessContext } from '../../common/access';
import { CurrentUser } from '../../decorators';
import { ProjectsService } from './projects.service';

/** Portal-facing project detail: a customer's project with phases and milestones. */
@ApiTags('projects')
@Controller('projects')
export class ProjectsPortalController {
  constructor(private readonly projects: ProjectsService) {}

  @Get(':id/detail')
  @ApiBearerAuth()
  detail(
    @CurrentUser() user: AccessContext,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.projects.portalDetail(user, id);
  }
}
