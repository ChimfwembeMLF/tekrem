import { Injectable } from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';

import {
  BaseCrudService,
  type ResourcePolicy,
  type WriteContext,
} from '../../common/crud';
import { AppRole } from '../../constants';
import { NotificationsService } from '../notifications/notifications.service';
import { StockMovementsService } from '../inventory/stock-movements.service';
import { SupplierPurchaseOrderEntity } from './entities/supplier-purchase-order.entity';

/** purchase-orders: staff manage; delete is admin-only (resources.md). */
export const PURCHASE_ORDER_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: ['staff'],
};

const RECEIVED_ROLES = [
  AppRole.SUPER_ADMIN,
  AppRole.MANAGING_DIRECTOR,
  AppRole.INVENTORY_OFFICER,
  AppRole.FINANCE_OFFICER,
];
const STATUS_ROLES = [
  AppRole.SUPER_ADMIN,
  AppRole.MANAGING_DIRECTOR,
  AppRole.INVENTORY_OFFICER,
];

@Injectable()
export class PurchaseOrdersService extends BaseCrudService<SupplierPurchaseOrderEntity> {
  constructor(
    dataSource: DataSource,
    private readonly notifications: NotificationsService,
    private readonly stock: StockMovementsService,
  ) {
    super(dataSource, {
      entity: SupplierPurchaseOrderEntity,
      policy: PURCHASE_ORDER_POLICY,
      searchColumns: ['poNumber'],
      documentNumber: { type: 'purchase_order', field: 'poNumber' },
      includes: {
        supplier: {
          foreignKey: 'supplierId',
          table: 'suppliers',
          labelColumn: 'name',
        },
      },
    });
  }

  /** recalc_po_total: order total is the sum of its item line totals. */
  async recalculateTotal(
    manager: EntityManager,
    purchaseOrderId: string,
  ): Promise<void> {
    await manager.query(
      `UPDATE supplier_purchase_orders p
          SET total = COALESCE(
            (SELECT sum(line_total) FROM purchase_order_items WHERE purchase_order_id = $1), 0)
        WHERE p.id = $1`,
      [purchaseOrderId],
    );
  }

  // trg_po_received: receiving posts stock receipts; any status change notifies.
  protected async afterUpdate(
    before: SupplierPurchaseOrderEntity,
    after: SupplierPurchaseOrderEntity,
    write: WriteContext,
  ): Promise<void> {
    if (before.status === after.status) {
      return;
    }
    if (after.status === 'received') {
      await this.stock.applyPurchaseReceipt(
        write,
        after.id,
        after.poNumber,
        after.createdBy,
      );
      await this.notifications.notifyRoles(write, RECEIVED_ROLES, {
        title: `Purchase order ${after.poNumber} received`,
        body: 'Stock levels have been updated automatically.',
        link: `/app/procurement/${after.id}`,
        category: 'procurement',
      });
    } else {
      await this.notifications.notifyRoles(write, STATUS_ROLES, {
        title: `Purchase order ${after.poNumber} is ${after.status.replace(
          /_/g,
          ' ',
        )}`,
        body: null,
        link: `/app/procurement/${after.id}`,
        category: 'procurement',
      });
    }
  }
}
