import {
  BadRequestException,
  Controller,
  Headers,
  Post,
  Req,
  type RawBodyRequest,
} from '@nestjs/common';
import { ApiExcludeEndpoint } from '@nestjs/swagger';
import type { Request } from 'express';

import { PublicRoute } from '../../decorators';
import { RelayPaymentsService } from './relay-payments.service';

/**
 * Receives Relay payment webhooks. Public (no JWT) but authenticated by the HMAC-SHA256 signature
 * over the raw body — so `rawBody: true` must be enabled on the Nest app (see main.ts).
 * Configure Relay to POST to `{APP}/api/v1/webhooks/relay`.
 */
@Controller('webhooks')
export class RelayWebhookController {
  constructor(private readonly payments: RelayPaymentsService) {}

  @Post('relay')
  @PublicRoute()
  @ApiExcludeEndpoint()
  relay(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-relay-signature') signature?: string,
  ) {
    const raw = req.rawBody;
    if (!raw) {
      throw new BadRequestException('Missing request body');
    }
    return this.payments.handleWebhook(raw, signature);
  }
}
