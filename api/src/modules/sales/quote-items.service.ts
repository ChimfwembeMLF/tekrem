import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import {
  BaseCrudService,
  type ResourcePolicy,
  type WriteContext,
} from '../../common/crud';
import { QuoteItemEntity } from './entities/quote-item.entity';
import { QuotesService } from './quotes.service';

/** quote-items: staff manage; hard delete is admin-only (child line item, resources.md). */
export const QUOTE_ITEM_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: 'none',
};

@Injectable()
export class QuoteItemsService extends BaseCrudService<QuoteItemEntity> {
  constructor(
    dataSource: DataSource,
    private readonly quotes: QuotesService,
  ) {
    super(dataSource, {
      entity: QuoteItemEntity,
      policy: QUOTE_ITEM_POLICY,
      searchColumns: ['description'],
    });
  }

  // Any item write recomputes the parent quote's subtotal/tax/total.
  protected async afterCreate(
    created: QuoteItemEntity,
    write: WriteContext,
  ): Promise<void> {
    await this.quotes.recalculateTotals(write.manager, created.quoteId);
  }

  protected async afterUpdate(
    before: QuoteItemEntity,
    after: QuoteItemEntity,
    write: WriteContext,
  ): Promise<void> {
    await this.quotes.recalculateTotals(write.manager, after.quoteId);
    if (before.quoteId !== after.quoteId) {
      await this.quotes.recalculateTotals(write.manager, before.quoteId);
    }
  }

  protected async afterRemove(
    row: QuoteItemEntity,
    write: WriteContext,
  ): Promise<void> {
    await this.quotes.recalculateTotals(write.manager, row.quoteId);
  }
}
