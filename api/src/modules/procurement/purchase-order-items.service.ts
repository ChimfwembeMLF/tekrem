import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import {
  BaseCrudService,
  type ResourcePolicy,
  type WriteContext,
} from '../../common/crud';
import { PurchaseOrderItemEntity } from './entities/purchase-order-item.entity';
import { PurchaseOrdersService } from './purchase-orders.service';

/** purchase-order-items: staff manage; hard delete is admin-only (child, resources.md). */
export const PURCHASE_ORDER_ITEM_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: 'none',
};

@Injectable()
export class PurchaseOrderItemsService extends BaseCrudService<PurchaseOrderItemEntity> {
  constructor(
    dataSource: DataSource,
    private readonly purchaseOrders: PurchaseOrdersService,
  ) {
    super(dataSource, {
      entity: PurchaseOrderItemEntity,
      policy: PURCHASE_ORDER_ITEM_POLICY,
      searchColumns: ['description'],
    });
  }

  // recalc_po_total: any item write recomputes the parent order's total.
  protected async afterCreate(
    created: PurchaseOrderItemEntity,
    write: WriteContext,
  ): Promise<void> {
    await this.purchaseOrders.recalculateTotal(
      write.manager,
      created.purchaseOrderId,
    );
  }

  protected async afterUpdate(
    before: PurchaseOrderItemEntity,
    after: PurchaseOrderItemEntity,
    write: WriteContext,
  ): Promise<void> {
    await this.purchaseOrders.recalculateTotal(
      write.manager,
      after.purchaseOrderId,
    );
    if (before.purchaseOrderId !== after.purchaseOrderId) {
      await this.purchaseOrders.recalculateTotal(
        write.manager,
        before.purchaseOrderId,
      );
    }
  }

  protected async afterRemove(
    row: PurchaseOrderItemEntity,
    write: WriteContext,
  ): Promise<void> {
    await this.purchaseOrders.recalculateTotal(
      write.manager,
      row.purchaseOrderId,
    );
  }
}
