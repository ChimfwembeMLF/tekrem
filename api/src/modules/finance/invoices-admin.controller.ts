import {
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';

import type { AccessContext } from '../../common/access';
import { Access, CurrentUser } from '../../decorators';
import { InvoiceEntity } from './entities/invoice.entity';
import { InvoicesService } from './invoices.service';

/** Admin operations on invoices (triggerable by a scheduler or on demand). */
@ApiTags('invoices')
@ApiBearerAuth()
@Controller('invoices')
export class InvoicesAdminController {
  constructor(private readonly invoices: InvoicesService) {}

  /** Flag overdue invoices and send reminders. Idempotent — only new overdue invoices notify. */
  @Post('overdue-sweep')
  @Access('admin')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ schema: { properties: { flagged: { type: 'number' } } } })
  overdueSweep() {
    return this.invoices.runOverdueSweep();
  }

  /**
   * Convert an accepted quotation into a new draft invoice (copies line items and totals,
   * links back via quoteId). Idempotent: returns the existing invoice if the quote already
   * has one. Staff-only.
   */
  @Post('from-quote/:quoteId')
  @Access('staff')
  @ApiCreatedResponse({ type: InvoiceEntity })
  convertFromQuote(
    @CurrentUser() user: AccessContext,
    @Param('quoteId', ParseUUIDPipe) quoteId: string,
  ) {
    return this.invoices.createFromQuote(user, quoteId);
  }
}
