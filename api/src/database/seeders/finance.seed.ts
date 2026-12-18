import { InvoiceStatus, PaymentMethod } from '../../constants';
import { InvoiceEntity } from '../../modules/finance/entities/invoice.entity';
import { InvoiceItemEntity } from '../../modules/finance/entities/invoice-item.entity';
import { PaymentEntity } from '../../modules/finance/entities/payment.entity';
import { ExpenseEntity } from '../../modules/finance/entities/expense.entity';
import { FinanceLedgerEntryEntity } from '../../modules/finance/entities/finance-ledger-entry.entity';
import { SupplierEntity } from '../../modules/procurement/entities/supplier.entity';

import {
  type SeedContext,
  allClients,
  allProjects,
  at,
  dateOnly,
  isEmpty,
  money,
  resolveUsers,
} from './helpers';

/** Seed invoices (+items), payments, expenses and a couple of manual ledger entries. */
export async function seedFinance(ctx: SeedContext): Promise<void> {
  const { adminId, financeId } = await resolveUsers(ctx.ds);
  const clients = await allClients(ctx.ds);
  const projects = await allProjects(ctx.ds);
  const projectByCode = (code: string): string | null =>
    projects.find((p) => p.code === code)?.id ?? null;

  const invoices = ctx.ds.getRepository(InvoiceEntity);
  if (await isEmpty(ctx.ds, InvoiceEntity)) {
    const items = ctx.ds.getRepository(InvoiceItemEntity);
    const payments = ctx.ds.getRepository(PaymentEntity);

    const inv1 = await invoices.save(
      invoices.create({
        invoiceNumber: 'INV-2026-0001',
        clientId: clients[0]?.id ?? null,
        projectId: projectByCode('PRJ-001'),
        status: InvoiceStatus.PAID,
        issueDate: dateOnly(-40),
        dueDate: dateOnly(-10),
        currency: 'ZMW',
        subtotal: money(520000),
        taxRate: money(16),
        taxAmount: money(83200),
        discount: money(0),
        total: money(603200),
        amountPaid: money(603200),
        notes: 'Milestone 1 & 2 billing.',
        createdBy: financeId,
      }),
    );
    await items.save(
      items.create([
        {
          invoiceId: inv1.id,
          description: 'Discovery & UX design',
          quantity: money(1),
          unit: 'project',
          unitPrice: money(120000),
          lineTotal: money(120000),
          position: 0,
        },
        {
          invoiceId: inv1.id,
          description: 'Portal development (milestone 2)',
          quantity: money(1),
          unit: 'project',
          unitPrice: money(400000),
          lineTotal: money(400000),
          position: 1,
        },
      ]),
    );
    await payments.save(
      payments.create({
        invoiceId: inv1.id,
        clientId: clients[0]?.id ?? null,
        amount: money(603200),
        method: PaymentMethod.BANK_TRANSFER,
        reference: 'TT-889900',
        paidAt: at(-9),
        createdBy: financeId,
      }),
    );

    const inv2 = await invoices.save(
      invoices.create({
        invoiceNumber: 'INV-2026-0002',
        clientId: clients[1]?.id ?? null,
        projectId: projectByCode('PRJ-002'),
        status: InvoiceStatus.PARTIAL,
        issueDate: dateOnly(-15),
        dueDate: dateOnly(15),
        currency: 'ZMW',
        subtotal: money(140000),
        taxRate: money(16),
        taxAmount: money(22400),
        discount: money(0),
        total: money(162400),
        amountPaid: money(80000),
        notes: 'Campaign microsite — 50% upfront.',
        createdBy: financeId,
      }),
    );
    await items.save(
      items.create([
        {
          invoiceId: inv2.id,
          description: 'Campaign microsite',
          quantity: money(1),
          unit: 'project',
          unitPrice: money(140000),
          lineTotal: money(140000),
          position: 0,
        },
      ]),
    );
    await payments.save(
      payments.create({
        invoiceId: inv2.id,
        clientId: clients[1]?.id ?? null,
        amount: money(80000),
        method: PaymentMethod.MOBILE_MONEY,
        reference: 'MM-443322',
        paidAt: at(-12),
        createdBy: financeId,
      }),
    );

    const inv3 = await invoices.save(
      invoices.create({
        invoiceNumber: 'INV-2026-0003',
        clientId: clients[2]?.id ?? null,
        projectId: projectByCode('PRJ-003'),
        status: InvoiceStatus.OVERDUE,
        issueDate: dateOnly(-45),
        dueDate: dateOnly(-15),
        currency: 'ZMW',
        subtotal: money(30000),
        taxRate: money(16),
        taxAmount: money(4800),
        discount: money(0),
        total: money(34800),
        amountPaid: money(0),
        notes: 'Awaiting payment.',
        createdBy: financeId,
      }),
    );
    await items.save(
      items.create([
        {
          invoiceId: inv3.id,
          description: 'Initial design concepts',
          quantity: money(1),
          unit: 'project',
          unitPrice: money(30000),
          lineTotal: money(30000),
          position: 0,
        },
      ]),
    );

    const inv4 = await invoices.save(
      invoices.create({
        invoiceNumber: 'INV-2026-0004',
        clientId: clients[1]?.id ?? null,
        status: InvoiceStatus.DRAFT,
        issueDate: dateOnly(-1),
        dueDate: dateOnly(29),
        currency: 'ZMW',
        subtotal: money(25000),
        taxRate: money(16),
        taxAmount: money(4000),
        discount: money(0),
        total: money(29000),
        amountPaid: money(0),
        createdBy: financeId,
      }),
    );
    await items.save(
      items.create([
        {
          invoiceId: inv4.id,
          description: 'Monthly retainer — support',
          quantity: money(1),
          unit: 'month',
          unitPrice: money(25000),
          lineTotal: money(25000),
          position: 0,
        },
      ]),
    );

    ctx.log('Seeded 4 invoices with items and 2 payments');
  } else {
    ctx.log('Invoices already present — skipped');
  }

  // Expenses.
  if (await isEmpty(ctx.ds, ExpenseEntity)) {
    const suppliers = await ctx.ds
      .getRepository(SupplierEntity)
      .find({ order: { name: 'ASC' } });
    const supplierId = (name: string): string | null =>
      suppliers.find((s) => s.name === name)?.id ?? null;
    const expenses = ctx.ds.getRepository(ExpenseEntity);
    await expenses.save(
      expenses.create([
        {
          category: 'Rent',
          description: 'Office rent — Lusaka',
          amount: money(18000),
          spentAt: dateOnly(-28),
          createdBy: financeId,
        },
        {
          category: 'Utilities',
          description: 'ZESCO electricity',
          amount: money(4200),
          spentAt: dateOnly(-26),
          createdBy: financeId,
        },
        {
          category: 'Software',
          description: 'Cloud hosting (monthly)',
          amount: money(6500),
          supplierId: supplierId('Cloud Hosting Co'),
          spentAt: dateOnly(-20),
          createdBy: financeId,
        },
        {
          category: 'Materials',
          description: 'Paper restock',
          amount: money(45000),
          supplierId: supplierId('Paper Mills Zambia'),
          spentAt: dateOnly(-30),
          createdBy: adminId,
        },
        {
          category: 'Transport',
          description: 'Fuel & deliveries',
          amount: money(3100),
          spentAt: dateOnly(-7),
          createdBy: financeId,
        },
      ]),
    );
    ctx.log('Seeded 5 expenses');
  } else {
    ctx.log('Expenses already present — skipped');
  }

  // A couple of manual ledger entries (kind must be salary|statutory|manual).
  if (await isEmpty(ctx.ds, FinanceLedgerEntryEntity)) {
    const ledger = ctx.ds.getRepository(FinanceLedgerEntryEntity);
    await ledger.save(
      ledger.create([
        {
          entryDate: dateOnly(-60),
          description: 'Opening bank balance',
          amount: money(250000),
          kind: 'manual',
          status: 'posted',
          reference: 'OPENING',
          createdBy: financeId,
          postedAt: at(-60),
        },
        {
          entryDate: dateOnly(-5),
          description: 'Bank charges',
          amount: money(-450),
          kind: 'manual',
          status: 'posted',
          reference: 'CHG-01',
          createdBy: financeId,
          postedAt: at(-5),
        },
      ]),
    );
    ctx.log('Seeded 2 manual ledger entries');
  } else {
    ctx.log('Ledger entries already present — skipped');
  }
}
