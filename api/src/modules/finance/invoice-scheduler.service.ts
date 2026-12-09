import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

import { InvoicesService } from './invoices.service';

/** Runs the overdue-invoice sweep once a day. The sweep itself is idempotent. */
@Injectable()
export class OverdueInvoiceScheduler {
  private readonly logger = new Logger(OverdueInvoiceScheduler.name);

  constructor(private readonly invoices: InvoicesService) {}

  @Cron(CronExpression.EVERY_DAY_AT_8AM, { name: 'overdue-invoice-sweep' })
  async sweep(): Promise<void> {
    try {
      const { flagged } = await this.invoices.runOverdueSweep();
      if (flagged > 0) {
        this.logger.log(`Overdue sweep flagged ${flagged} invoice(s)`);
      }
    } catch (error) {
      this.logger.error(
        'Overdue invoice sweep failed',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
