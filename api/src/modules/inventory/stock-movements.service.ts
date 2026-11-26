import { Injectable } from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';

import {
  BaseCrudService,
  type ResourcePolicy,
  type WriteContext,
} from '../../common/crud';
import { AppRole, MovementType } from '../../constants';
import { NotificationsService } from '../notifications/notifications.service';
import { StockMovementEntity } from './entities/stock-movement.entity';

/** stock-movements: staff manage; delete is admin-only; not archivable (resources.md). */
export const STOCK_MOVEMENT_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: 'none',
};

const LOW_STOCK_ROLES = [
  AppRole.SUPER_ADMIN,
  AppRole.MANAGING_DIRECTOR,
  AppRole.INVENTORY_OFFICER,
  AppRole.PRODUCTION_MANAGER,
];

/** Signed effect of a movement on the item's quantity (apply_stock_movement). */
export function movementDelta(type: MovementType, quantity: number): number {
  switch (type) {
    case MovementType.IN:
      return quantity;
    case MovementType.OUT:
    case MovementType.WASTE:
      return -quantity;
    default:
      return quantity; // adjustment
  }
}

@Injectable()
export class StockMovementsService extends BaseCrudService<StockMovementEntity> {
  constructor(
    dataSource: DataSource,
    private readonly notifications: NotificationsService,
  ) {
    super(dataSource, {
      entity: StockMovementEntity,
      policy: STOCK_MOVEMENT_POLICY,
      searchColumns: ['reference'],
    });
  }

  /** Atomic read-free increment, so concurrent movements never lose updates (T138). */
  private applyDelta(
    manager: EntityManager,
    itemId: string,
    delta: number,
  ): Promise<unknown> {
    return manager.query(
      `UPDATE inventory_items SET quantity = quantity + $2 WHERE id = $1`,
      [itemId, delta],
    );
  }

  /** Low-stock alert (apply_stock_movement notify branch), only for the affected item. */
  private async notifyLowStock(
    write: WriteContext,
    itemId: string,
  ): Promise<void> {
    const [item] = await write.manager.query<
      {
        name: string;
        quantity: string;
        unit: string;
        reorder_level: string;
      }[]
    >(
      `SELECT name, quantity, unit, reorder_level FROM inventory_items
        WHERE id = $1 AND quantity <= reorder_level`,
      [itemId],
    );
    if (item) {
      await this.notifications.notifyRoles(write, LOW_STOCK_ROLES, {
        title: `Low stock: ${item.name}`,
        body: `On hand ${item.quantity} ${item.unit} (reorder level ${item.reorder_level})`,
        link: '/app/inventory',
        category: 'inventory',
      });
    }
  }

  private delta(row: Pick<StockMovementEntity, 'movementType' | 'quantity'>) {
    return movementDelta(row.movementType, Number(row.quantity));
  }

  protected async afterCreate(
    created: StockMovementEntity,
    write: WriteContext,
  ): Promise<void> {
    await this.applyDelta(
      write.manager,
      created.inventoryItemId,
      this.delta(created),
    );
    await this.notifyLowStock(write, created.inventoryItemId);
  }

  protected async afterUpdate(
    before: StockMovementEntity,
    after: StockMovementEntity,
    write: WriteContext,
  ): Promise<void> {
    await this.applyDelta(
      write.manager,
      before.inventoryItemId,
      -this.delta(before),
    );
    await this.applyDelta(
      write.manager,
      after.inventoryItemId,
      this.delta(after),
    );
    await this.notifyLowStock(write, after.inventoryItemId);
  }

  protected async afterRemove(
    row: StockMovementEntity,
    write: WriteContext,
  ): Promise<void> {
    await this.applyDelta(write.manager, row.inventoryItemId, -this.delta(row));
  }

  /**
   * Ports the `trg_po_received` stock side: for every purchase-order item with a stock item,
   * insert an `in` movement and apply the quantity, inside the caller's transaction.
   */
  async applyPurchaseReceipt(
    write: WriteContext,
    purchaseOrderId: string,
    poNumber: string,
    createdBy: string | null,
  ): Promise<void> {
    const items = await write.manager.query<
      { inventory_item_id: string; quantity: string }[]
    >(
      `SELECT inventory_item_id, quantity FROM purchase_order_items
        WHERE purchase_order_id = $1 AND inventory_item_id IS NOT NULL`,
      [purchaseOrderId],
    );
    for (const item of items) {
      await write.manager.query(
        `INSERT INTO stock_movements
           (inventory_item_id, movement_type, quantity, reference, notes, created_by)
         VALUES ($1, 'in', $2, $3, 'Auto receipt from purchase order', $4)`,
        [item.inventory_item_id, item.quantity, poNumber, createdBy],
      );
      await this.applyDelta(
        write.manager,
        item.inventory_item_id,
        Number(item.quantity),
      );
      await this.notifyLowStock(write, item.inventory_item_id);
    }
  }
}
