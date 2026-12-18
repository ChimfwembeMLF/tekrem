import { MovementType } from '../../constants';
import { InventoryItemEntity } from '../../modules/inventory/entities/inventory-item.entity';
import { StockMovementEntity } from '../../modules/inventory/entities/stock-movement.entity';

import { type SeedContext, isEmpty, money, resolveUsers } from './helpers';

/** Seed inventory items and a short stock-movement history. */
export async function seedInventory(ctx: SeedContext): Promise<void> {
  if (!(await isEmpty(ctx.ds, InventoryItemEntity))) {
    ctx.log('Inventory already present — skipped');
    return;
  }

  const { inventoryOfficerId } = await resolveInventoryUser(ctx);
  const items = ctx.ds.getRepository(InventoryItemEntity);

  const saved = await items.save(
    items.create([
      {
        sku: 'PPR-A4-80',
        name: 'A4 coated paper 80gsm',
        category: 'Paper',
        unit: 'ream',
        quantity: money(280),
        reorderLevel: money(50),
        unitCost: money(120),
        location: 'Store A — Shelf 1',
      },
      {
        sku: 'PPR-A3-120',
        name: 'A3 coated paper 120gsm',
        category: 'Paper',
        unit: 'ream',
        quantity: money(45),
        reorderLevel: money(40),
        unitCost: money(150),
        location: 'Store A — Shelf 2',
      },
      {
        sku: 'INK-CMYK',
        name: 'CMYK ink set',
        category: 'Ink',
        unit: 'set',
        quantity: money(8),
        reorderLevel: money(10),
        unitCost: money(1500),
        location: 'Store B — Cabinet 1',
      },
      {
        sku: 'VNL-BAN',
        name: 'Vinyl banner roll',
        category: 'Substrate',
        unit: 'roll',
        quantity: money(15),
        reorderLevel: money(5),
        unitCost: money(900),
        location: 'Store B — Rack 3',
      },
      {
        sku: 'LAM-GLOSS',
        name: 'Gloss lamination film',
        category: 'Finishing',
        unit: 'roll',
        quantity: money(20),
        reorderLevel: money(6),
        unitCost: money(450),
        location: 'Store B — Rack 4',
      },
    ]),
  );
  ctx.log(`Seeded ${saved.length} inventory items`);

  const bySku = new Map(saved.map((i) => [i.sku, i.id]));
  const movements = ctx.ds.getRepository(StockMovementEntity);
  await movements.save(
    movements.create([
      {
        inventoryItemId: bySku.get('PPR-A4-80')!,
        movementType: MovementType.IN,
        quantity: money(300),
        reference: 'PO-2026-0001',
        notes: 'Received from Paper Mills Zambia',
        createdBy: inventoryOfficerId,
      },
      {
        inventoryItemId: bySku.get('PPR-A4-80')!,
        movementType: MovementType.OUT,
        quantity: money(20),
        reference: 'JOB-2026-0001',
        notes: 'Issued to production',
        createdBy: inventoryOfficerId,
      },
      {
        inventoryItemId: bySku.get('INK-CMYK')!,
        movementType: MovementType.OUT,
        quantity: money(2),
        reference: 'JOB-2026-0001',
        createdBy: inventoryOfficerId,
      },
      {
        inventoryItemId: bySku.get('PPR-A3-120')!,
        movementType: MovementType.WASTE,
        quantity: money(3),
        notes: 'Misprint spoilage',
        createdBy: inventoryOfficerId,
      },
    ]),
  );
  ctx.log('Seeded stock movements');
}

async function resolveInventoryUser(
  ctx: SeedContext,
): Promise<{ inventoryOfficerId: string }> {
  const { byEmail, adminId } = await resolveUsers(ctx.ds);
  return {
    inventoryOfficerId: byEmail.get('inventory@tekrem.test') ?? adminId,
  };
}
