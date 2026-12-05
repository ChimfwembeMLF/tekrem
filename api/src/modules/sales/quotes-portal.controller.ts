import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

import type { AccessContext } from '../../common/access';
import { CurrentUser } from '../../decorators';
import { QuoteEntity } from './entities/quote.entity';
import { QuotesService } from './quotes.service';

class QuoteRespondDto {
  @IsIn(['accept', 'reject'])
  action: 'accept' | 'reject';
}

/**
 * Portal-facing quote action: a signed-in customer accepts or declines one of their quotations.
 * Ownership is enforced in the service against the caller's portalClientIds.
 */
@ApiTags('quotes')
@Controller('quotes')
export class QuotesPortalController {
  constructor(private readonly quotes: QuotesService) {}

  @Get(':id/detail')
  @ApiBearerAuth()
  detail(
    @CurrentUser() user: AccessContext,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.quotes.portalDetail(user, id);
  }

  @Post(':id/respond')
  @ApiBearerAuth()
  @ApiOkResponse({ type: QuoteEntity })
  respond(
    @CurrentUser() user: AccessContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: QuoteRespondDto,
  ): Promise<QuoteEntity> {
    return this.quotes.respondAsPortal(user, id, dto.action);
  }
}
