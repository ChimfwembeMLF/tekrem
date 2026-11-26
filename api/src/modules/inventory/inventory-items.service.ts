import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { InventoryItemEntity } from './entities/inventory-item.entity';

/** inventory-items: staff manage; delete is admin-only (resources.md). */
export const INVENTORY_ITEM_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: ['staff'],
};

@Injectable()
export class InventoryItemsService extends BaseCrudService<InventoryItemEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: InventoryItemEntity,
      policy: INVENTORY_ITEM_POLICY,
      searchColumns: ['sku', 'name'],
    });
  }
}
