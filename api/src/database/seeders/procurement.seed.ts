import { PoStatus } from '../../constants';
import { SupplierEntity } from '../../modules/procurement/entities/supplier.entity';
import { SupplierPurchaseOrderEntity } from '../../modules/procurement/entities/supplier-purchase-order.entity';
import { PurchaseOrderItemEntity } from '../../modules/procurement/entities/purchase-order-item.entity';

import {
  type SeedContext,
  allInventory,
  dateOnly,
  isEmpty,
  money,
  resolveUsers,
} from './helpers';

/** Seed suppliers and a couple of purchase orders with line items. */
export async function seedProcurement(ctx: SeedContext): Promise<void> {
  const { adminId } = await resolveUsers(ctx.ds);
  const suppliers = ctx.ds.getRepository(SupplierEntity);

  if (await isEmpty(ctx.ds, SupplierEntity)) {
    await suppliers.save(
      suppliers.create([
        {
          name: 'Paper Mills Zambia',
          contactName: 'Grace Phiri',
          email: 'sales@papermills.co.zm',
          phone: '+260 211 300300',
          address: 'Industrial Area, Lusaka',
          category: 'Paper & substrates',
          active: true,
          notes: 'Primary paper supplier.',
        },
        {
          name: 'InkTech Supplies',
          contactName: 'John Banda',
          email: 'orders@inktech.co.zm',
          phone: '+260 977 123456',
          address: 'Ndola',
          category: 'Inks & toners',
          active: true,
        },
        {
          name: 'MachineParts Africa',
          contactName: 'Linda Mumba',
          email: 'support@machineparts.africa',
          phone: '+260 966 998877',
          category: 'Spare parts',
          active: true,
        },
        {
          name: 'Cloud Hosting Co',
          contactName: 'Ops Team',
          email: 'billing@cloudhost.io',
          category: 'IT & hosting',
          active: true,
          notes: 'Monthly cloud infrastructure.',
        },
      ]),
    );
    ctx.log('Seeded 4 suppliers');
  } else {
    ctx.log('Suppliers already present — skipped');
  }

  if (!(await isEmpty(ctx.ds, SupplierPurchaseOrderEntity))) {
    ctx.log('Purchase orders already present — skipped');
    return;
  }

  const supplierRows = await suppliers.find({ order: { name: 'ASC' } });
  const inventory = await allInventory(ctx.ds);
  const orders = ctx.ds.getRepository(SupplierPurchaseOrderEntity);
  const items = ctx.ds.getRepository(PurchaseOrderItemEntity);
  const supplierId = (name: string): string | null =>
    supplierRows.find((s) => s.name === name)?.id ?? null;
  const inv = (sku: string): string | null =>
    inventory.find((i) => i.sku === sku)?.id ?? null;

  const po1 = await orders.save(
    orders.create({
      poNumber: 'PO-2026-0001',
      supplierId: supplierId('Paper Mills Zambia'),
      status: PoStatus.RECEIVED,
      orderDate: dateOnly(-30),
      expectedDate: dateOnly(-20),
      currency: 'ZMW',
      total: money(45000),
      notes: 'Restock of coated paper.',
      createdBy: adminId,
    }),
  );
  await items.save(
    items.create([
      {
        purchaseOrderId: po1.id,
        inventoryItemId: inv('PPR-A4-80'),
        description: 'A4 coated paper 80gsm (ream)',
        quantity: money(300),
        unitCost: money(120),
        lineTotal: money(36000),
      },
      {
        purchaseOrderId: po1.id,
        inventoryItemId: inv('PPR-A3-120'),
        description: 'A3 coated paper 120gsm (ream)',
        quantity: money(60),
        unitCost: money(150),
        lineTotal: money(9000),
      },
    ]),
  );

  const po2 = await orders.save(
    orders.create({
      poNumber: 'PO-2026-0002',
      supplierId: supplierId('InkTech Supplies'),
      status: PoStatus.SENT,
      orderDate: dateOnly(-5),
      expectedDate: dateOnly(5),
      currency: 'ZMW',
      total: money(18000),
      notes: 'CMYK ink cartridges.',
      createdBy: adminId,
    }),
  );
  await items.save(
    items.create([
      {
        purchaseOrderId: po2.id,
        inventoryItemId: inv('INK-CMYK'),
        description: 'CMYK ink set',
        quantity: money(12),
        unitCost: money(1500),
        lineTotal: money(18000),
      },
    ]),
  );

  ctx.log('Seeded 2 purchase orders with line items');
}
