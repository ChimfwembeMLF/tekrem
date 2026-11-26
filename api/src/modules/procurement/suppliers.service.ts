import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { SupplierEntity } from './entities/supplier.entity';

/** suppliers: staff manage; delete is admin-only (resources.md). */
export const SUPPLIER_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: ['staff'],
};

@Injectable()
export class SuppliersService extends BaseCrudService<SupplierEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: SupplierEntity,
      policy: SUPPLIER_POLICY,
      searchColumns: ['name', 'contactName'],
    });
  }
}
