import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { PrintRunEntity } from './entities/print-run.entity';

/** print-runs: staff manage; delete is admin-only (resources.md). */
export const PRINT_RUN_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: ['staff'],
};

@Injectable()
export class PrintRunsService extends BaseCrudService<PrintRunEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: PrintRunEntity,
      policy: PRINT_RUN_POLICY,
      searchColumns: ['notes'],
    });
  }
}
