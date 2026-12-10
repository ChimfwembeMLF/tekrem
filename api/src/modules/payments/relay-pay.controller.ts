import { Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';

import type { AccessContext } from '../../common/access';
import { CurrentUser } from '../../decorators';
import { RelayPaymentsService } from './relay-payments.service';

/**
 * Mobile-money collection for a specific invoice. Available to staff and to the portal customer
 * who owns the invoice (ownership is enforced in the service).
 */
@ApiTags('invoices')
@Controller('invoices')
export class RelayPayController {
  constructor(private readonly payments: RelayPaymentsService) {}

  /** Create (or reuse) a hosted mobile-money pay link for the invoice balance. */
  @Post(':id/pay-link')
  @ApiBearerAuth()
  @ApiOkResponse({
    description: 'A hosted-checkout reference, URL and QR image.',
  })
  create(
    @CurrentUser() user: AccessContext,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.payments.createPayLink(user, id);
  }

  /** Latest mobile-money intent status for the invoice. */
  @Get(':id/pay-link')
  @ApiBearerAuth()
  status(
    @CurrentUser() user: AccessContext,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.payments.getStatus(user, id);
  }
}
