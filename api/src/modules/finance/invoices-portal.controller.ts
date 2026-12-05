import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import type { AccessContext } from '../../common/access';
import { CurrentUser } from '../../decorators';
import { InvoicesService } from './invoices.service';

/** Portal-facing invoice detail: a customer's invoice with items and payments. */
@ApiTags('invoices')
@Controller('invoices')
export class InvoicesPortalController {
  constructor(private readonly invoices: InvoicesService) {}

  @Get(':id/detail')
  @ApiBearerAuth()
  detail(
    @CurrentUser() user: AccessContext,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.invoices.portalDetail(user, id);
  }
}
