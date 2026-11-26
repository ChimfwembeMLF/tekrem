import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { FinanceLedgerEntryEntity } from './entities/finance-ledger-entry.entity';

/** finance-ledger: admin read-only; entries are written only by services (resources.md). */
export const FINANCE_LEDGER_POLICY: ResourcePolicy = {
  read: ['admin'],
  create: 'none',
  update: 'none',
  remove: 'none',
  archive: 'none',
};

@Injectable()
export class FinanceLedgerService extends BaseCrudService<FinanceLedgerEntryEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: FinanceLedgerEntryEntity,
      policy: FINANCE_LEDGER_POLICY,
      searchColumns: ['description', 'reference'],
    });
  }
}
