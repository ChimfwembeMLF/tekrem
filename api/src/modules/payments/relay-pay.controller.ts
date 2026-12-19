import { Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';

import type { AccessContext } from '../../common/access';
import { Access, CurrentUser } from '../../decorators';
import { RelayPaymentsService } from './relay-payments.service';

/**
 * Mobile-money collection for a specific invoice. Available to staff and to the portal customer
 * who owns the invoice (ownership is enforced in the service).
 */
@ApiTags('invoices')
@Controller('invoices')
export class RelayPayController {
  constructor(private readonly payments: RelayPaymentsService) {}

  /**
   * Whether mobile-money collection is configured. Lets the client hide the "Pay with mobile
   * money" option when Relay is not set up. Any authenticated user (staff or portal) may ask.
   * Declared before the `:id` routes so `mobile-money` is never parsed as an invoice id.
   */
  @Get('mobile-money/enabled')
  @ApiBearerAuth()
  @ApiOkResponse({
    description: 'Whether mobile-money collection is available.',
  })
  enabled() {
    return this.payments.isMobileMoneyEnabled();
  }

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

/**
 * Relay pay-intent lookup for a recorded payment (payment detail page). Staff-only; returns null
 * when the payment did not originate from Relay.
 */
@ApiTags('payments')
@Controller('payments')
export class RelayIntentController {
  constructor(private readonly payments: RelayPaymentsService) {}

  @Get(':id/relay-intent')
  @Access('staff')
  @ApiBearerAuth()
  @ApiOkResponse({
    description: 'The Relay pay-intent behind the payment, or null.',
  })
  intent(@Param('id', ParseUUIDPipe) id: string) {
    return this.payments.intentForPayment(id);
  }
}
