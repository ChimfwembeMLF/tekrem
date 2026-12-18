import { QuoteStatus } from '../../constants';
import { QuoteEntity } from '../../modules/sales/entities/quote.entity';
import { QuoteItemEntity } from '../../modules/sales/entities/quote-item.entity';

import {
  type SeedContext,
  allClients,
  dateOnly,
  isEmpty,
  money,
  resolveUsers,
} from './helpers';

/** Seed sales quotes with their line items. */
export async function seedSales(ctx: SeedContext): Promise<void> {
  if (!(await isEmpty(ctx.ds, QuoteEntity))) {
    ctx.log('Quotes already present — skipped');
    return;
  }

  const { adminId, salesId } = await resolveUsers(ctx.ds);
  const clients = await allClients(ctx.ds);
  const quotes = ctx.ds.getRepository(QuoteEntity);
  const items = ctx.ds.getRepository(QuoteItemEntity);

  const q1 = await quotes.save(
    quotes.create({
      quoteNumber: 'QT-2026-0001',
      clientId: clients[0]?.id ?? null,
      title: 'Digital banking portal — phase 1',
      status: QuoteStatus.ACCEPTED,
      issueDate: dateOnly(-50),
      validUntil: dateOnly(-20),
      currency: 'ZMW',
      subtotal: money(520000),
      taxRate: money(16),
      taxAmount: money(83200),
      discount: money(0),
      total: money(603200),
      notes: 'Phased delivery over 3 months.',
      createdBy: salesId,
    }),
  );
  await items.save(
    items.create([
      {
        quoteId: q1.id,
        description: 'Discovery & UX design',
        quantity: money(1),
        unit: 'project',
        unitPrice: money(120000),
        lineTotal: money(120000),
        position: 0,
      },
      {
        quoteId: q1.id,
        description: 'Portal development',
        quantity: money(1),
        unit: 'project',
        unitPrice: money(320000),
        lineTotal: money(320000),
        position: 1,
      },
      {
        quoteId: q1.id,
        description: 'Payments integration',
        quantity: money(1),
        unit: 'project',
        unitPrice: money(80000),
        lineTotal: money(80000),
        position: 2,
      },
    ]),
  );

  const q2 = await quotes.save(
    quotes.create({
      quoteNumber: 'QT-2026-0002',
      clientId: clients[3]?.id ?? null,
      title: 'Delivery mobile app',
      status: QuoteStatus.SENT,
      issueDate: dateOnly(-7),
      validUntil: dateOnly(23),
      currency: 'ZMW',
      subtotal: money(120000),
      taxRate: money(16),
      taxAmount: money(19200),
      discount: money(0),
      total: money(139200),
      notes: 'iOS and Android.',
      createdBy: salesId,
    }),
  );
  await items.save(
    items.create([
      {
        quoteId: q2.id,
        description: 'Mobile app design',
        quantity: money(1),
        unit: 'project',
        unitPrice: money(40000),
        lineTotal: money(40000),
        position: 0,
      },
      {
        quoteId: q2.id,
        description: 'App development',
        quantity: money(1),
        unit: 'project',
        unitPrice: money(80000),
        lineTotal: money(80000),
        position: 1,
      },
    ]),
  );

  const q3 = await quotes.save(
    quotes.create({
      quoteNumber: 'QT-2026-0003',
      clientId: clients[2]?.id ?? null,
      title: 'Packaging artwork & print proofs',
      status: QuoteStatus.DRAFT,
      issueDate: dateOnly(-1),
      validUntil: dateOnly(29),
      currency: 'ZMW',
      subtotal: money(75000),
      taxRate: money(16),
      taxAmount: money(12000),
      discount: money(5000),
      total: money(82000),
      createdBy: adminId,
    }),
  );
  await items.save(
    items.create([
      {
        quoteId: q3.id,
        description: 'Packaging design',
        quantity: money(6),
        unit: 'design',
        unitPrice: money(10000),
        lineTotal: money(60000),
        position: 0,
      },
      {
        quoteId: q3.id,
        description: 'Print proofs',
        quantity: money(3),
        unit: 'set',
        unitPrice: money(5000),
        lineTotal: money(15000),
        position: 1,
      },
    ]),
  );

  ctx.log('Seeded 3 quotes with line items');
}
