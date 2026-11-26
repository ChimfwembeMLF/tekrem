import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { QuoteItemEntity } from './entities/quote-item.entity';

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
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: QuoteItemEntity,
      policy: QUOTE_ITEM_POLICY,
      searchColumns: ['description'],
    });
  }
}
