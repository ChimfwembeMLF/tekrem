import { Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { Access } from '../../decorators';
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
}
