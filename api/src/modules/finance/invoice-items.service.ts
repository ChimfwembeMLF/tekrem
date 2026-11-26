import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import {
  BaseCrudService,
  type ResourcePolicy,
  type WriteContext,
} from '../../common/crud';
import { InvoiceItemEntity } from './entities/invoice-item.entity';
import { InvoicesService } from './invoices.service';

/** invoice-items: staff manage; hard delete is admin-only (child line item, resources.md). */
export const INVOICE_ITEM_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: 'none',
};

@Injectable()
export class InvoiceItemsService extends BaseCrudService<InvoiceItemEntity> {
  constructor(
    dataSource: DataSource,
    private readonly invoices: InvoicesService,
  ) {
    super(dataSource, {
      entity: InvoiceItemEntity,
      policy: INVOICE_ITEM_POLICY,
      searchColumns: ['description'],
    });
  }

  // recalc_invoice_totals: any item write recomputes the parent invoice's totals.
  protected async afterCreate(
    created: InvoiceItemEntity,
    write: WriteContext,
  ): Promise<void> {
    await this.invoices.recalculateTotals(write.manager, created.invoiceId);
  }

  protected async afterUpdate(
    before: InvoiceItemEntity,
    after: InvoiceItemEntity,
    write: WriteContext,
  ): Promise<void> {
    await this.invoices.recalculateTotals(write.manager, after.invoiceId);
    if (before.invoiceId !== after.invoiceId) {
      await this.invoices.recalculateTotals(write.manager, before.invoiceId);
    }
  }

  protected async afterRemove(
    row: InvoiceItemEntity,
    write: WriteContext,
  ): Promise<void> {
    await this.invoices.recalculateTotals(write.manager, row.invoiceId);
  }
}
