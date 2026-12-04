import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import type { AccessContext } from '../../common/access';
import { Access, CurrentUser } from '../../decorators';
import { UpdateOrganizationDto } from './dtos/organization.dto';
import { OrganizationService } from './organization.service';

/** Organization (tenant-wide) settings. Everyone reads; admins edit. */
@ApiTags('organization')
@ApiBearerAuth()
@Controller('organization')
export class OrganizationController {
  constructor(private readonly organization: OrganizationService) {}

  @Get()
  @Access('staff')
  get() {
    return this.organization.getCurrent();
  }

  @Patch()
  @Access('admin')
  update(
    @CurrentUser() user: AccessContext,
    @Body() dto: UpdateOrganizationDto,
  ) {
    const { vatRate, ...rest } = dto;
    // `vat_rate` is a numeric column (string in the entity); coerce the validated number.
    return this.organization.update(
      { ...rest, ...(vatRate != null ? { vatRate: String(vatRate) } : {}) },
      user.userId,
    );
  }
}
