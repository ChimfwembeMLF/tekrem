import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { QuoteEntity } from './entities/quote.entity';

/** quotes: staff see all; a portal customer sees their own clients' quotes (resources.md). */
export const QUOTE_POLICY: ResourcePolicy = {
  read: ['staff', 'portal'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: ['staff'],
  portalColumn: 'clientId',
};

@Injectable()
export class QuotesService extends BaseCrudService<QuoteEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: QuoteEntity,
      policy: QUOTE_POLICY,
      searchColumns: ['quoteNumber', 'title'],
      documentNumber: { type: 'quote', field: 'quoteNumber' },
      includes: {
        client: {
          foreignKey: 'clientId',
          table: 'clients',
          labelColumn: 'name',
        },
      },
    });
  }
}
