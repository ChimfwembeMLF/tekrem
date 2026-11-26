import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { ExpenseEntity } from './entities/expense.entity';

/** expenses: staff manage; delete is admin-only (resources.md). */
export const EXPENSE_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: ['staff'],
};

@Injectable()
export class ExpensesService extends BaseCrudService<ExpenseEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: ExpenseEntity,
      policy: EXPENSE_POLICY,
      searchColumns: ['category', 'description'],
    });
  }
}
