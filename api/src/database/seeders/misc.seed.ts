import { ApprovalStatus, PriorityLevel, TicketStatus } from '../../constants';
import { SupportTicketEntity } from '../../modules/support/entities/support-ticket.entity';
import { ClientAssetEntity } from '../../modules/assets/entities/client-asset.entity';
import { HolidayEntity } from '../../modules/holidays/entities/holiday.entity';
import { ApprovalEntity } from '../../modules/approvals/entities/approval.entity';

import {
  type SeedContext,
  allClients,
  allProjects,
  at,
  dateOnly,
  isEmpty,
  resolveUsers,
} from './helpers';

/** Seed support tickets. */
export async function seedSupport(ctx: SeedContext): Promise<void> {
  if (!(await isEmpty(ctx.ds, SupportTicketEntity))) {
    ctx.log('Support tickets already present — skipped');
    return;
  }
  const { adminId, salesId } = await resolveUsers(ctx.ds);
  const clients = await allClients(ctx.ds);
  const projects = await allProjects(ctx.ds);
  const repo = ctx.ds.getRepository(SupportTicketEntity);
  await repo.save(
    repo.create([
      {
        ticketNumber: 'TKT-2026-0001',
        clientId: clients[0]?.id ?? null,
        projectId: projects[0]?.id ?? null,
        subject: 'Login fails on mobile',
        description: 'Some customers cannot sign in on Android.',
        category: 'Bug',
        contactName: 'Chanda M.',
        contactEmail: 'chanda@zanaco.co.zm',
        source: 'portal',
        priority: PriorityLevel.HIGH,
        status: TicketStatus.IN_PROGRESS,
        assigneeId: adminId,
        slaDueAt: at(1),
      },
      {
        ticketNumber: 'TKT-2026-0002',
        clientId: clients[1]?.id ?? null,
        subject: 'Request: add Chichewa copy',
        description: 'Please add a Chichewa translation for the microsite.',
        category: 'Change request',
        source: 'email',
        priority: PriorityLevel.MEDIUM,
        status: TicketStatus.OPEN,
        assigneeId: salesId,
      },
      {
        ticketNumber: 'TKT-2026-0003',
        clientId: clients[2]?.id ?? null,
        subject: 'Colour mismatch on proof',
        description: 'Brand red looks off on the latest proof.',
        category: 'Quality',
        source: 'phone',
        priority: PriorityLevel.URGENT,
        status: TicketStatus.RESOLVED,
        assigneeId: adminId,
        resolvedAt: at(-1),
      },
    ]),
  );
  ctx.log('Seeded 3 support tickets');
}

/** Seed client and internal (Tekrem-owned) assets. */
export async function seedAssets(ctx: SeedContext): Promise<void> {
  if (!(await isEmpty(ctx.ds, ClientAssetEntity))) {
    ctx.log('Assets already present — skipped');
    return;
  }
  const { adminId } = await resolveUsers(ctx.ds);
  const clients = await allClients(ctx.ds);
  const repo = ctx.ds.getRepository(ClientAssetEntity);
  await repo.save(
    repo.create([
      {
        clientId: clients[0]?.id ?? null,
        internal: false,
        name: 'Zanaco brand kit',
        assetType: 'Brand assets',
        location: 'Drive',
        notes: 'Logos, fonts, colour guide.',
        createdBy: adminId,
      },
      {
        clientId: clients[1]?.id ?? null,
        internal: false,
        name: 'MTN campaign artwork',
        assetType: 'Artwork',
        createdBy: adminId,
      },
      {
        clientId: null,
        internal: true,
        name: 'MacBook Pro 16"',
        assetType: 'Laptop',
        serialNumber: 'C02XABCDEF',
        location: 'Design studio',
        purchaseDate: dateOnly(-400),
        warrantyUntil: dateOnly(300),
        notes: 'Assigned to Creative Director.',
        createdBy: adminId,
      },
      {
        clientId: null,
        internal: true,
        name: 'Epson scanner',
        assetType: 'Peripheral',
        serialNumber: 'EPX-99812',
        location: 'Prepress',
        createdBy: adminId,
      },
    ]),
  );
  ctx.log('Seeded 4 assets (2 client, 2 internal)');
}

/** Seed Zambian public holidays for the current year. */
export async function seedHolidays(ctx: SeedContext): Promise<void> {
  if (!(await isEmpty(ctx.ds, HolidayEntity))) {
    ctx.log('Holidays already present — skipped');
    return;
  }
  const year = new Date().getFullYear();
  const repo = ctx.ds.getRepository(HolidayEntity);
  await repo.save(
    repo.create([
      { date: `${year}-01-01`, name: "New Year's Day" },
      { date: `${year}-03-08`, name: "International Women's Day" },
      { date: `${year}-03-12`, name: 'Youth Day' },
      { date: `${year}-05-01`, name: 'Labour Day' },
      { date: `${year}-05-25`, name: 'Africa Freedom Day' },
      { date: `${year}-07-06`, name: "Heroes' Day" },
      { date: `${year}-07-07`, name: 'Unity Day' },
      { date: `${year}-08-04`, name: 'Farmers Day' },
      { date: `${year}-10-18`, name: 'National Prayer Day' },
      { date: `${year}-10-24`, name: 'Independence Day' },
      { date: `${year}-12-25`, name: 'Christmas Day' },
    ]),
  );
  ctx.log('Seeded 11 public holidays');
}

/** Seed a couple of design/asset approvals. */
export async function seedApprovals(ctx: SeedContext): Promise<void> {
  if (!(await isEmpty(ctx.ds, ApprovalEntity))) {
    ctx.log('Approvals already present — skipped');
    return;
  }
  const { adminId } = await resolveUsers(ctx.ds);
  const clients = await allClients(ctx.ds);
  const projects = await allProjects(ctx.ds);
  const repo = ctx.ds.getRepository(ApprovalEntity);
  await repo.save(
    repo.create([
      {
        projectId: projects[2]?.id ?? null,
        clientId: clients[2]?.id ?? null,
        title: 'Packaging concept v1',
        version: 1,
        status: ApprovalStatus.CHANGES_REQUESTED,
        feedback: 'Make the logo larger; adjust the red.',
        requestedBy: adminId,
      },
      {
        projectId: projects[1]?.id ?? null,
        clientId: clients[1]?.id ?? null,
        title: 'Microsite hero banner',
        version: 2,
        status: ApprovalStatus.PENDING,
        requestedBy: adminId,
      },
    ]),
  );
  ctx.log('Seeded 2 approvals');
}

/**
 * Document types that are seeded with explicit numbers, and the table/column those numbers
 * live in. Keep in step with `document_sequences` (CreateDocumentSequences migration).
 */
const SEQUENCE_SOURCES: ReadonlyArray<{
  type: string;
  table: string;
  column: string;
}> = [
  { type: 'quote', table: 'quotes', column: 'quote_number' },
  { type: 'invoice', table: 'invoices', column: 'invoice_number' },
  { type: 'purchase_order', table: 'supplier_purchase_orders', column: 'po_number' },
  { type: 'production_job', table: 'production_jobs', column: 'job_number' },
  { type: 'ticket', table: 'support_tickets', column: 'ticket_number' },
];

/**
 * Align each document sequence's `next_number` with the highest number already present. Seeded
 * records carry explicit numbers (e.g. INV-2026-0004) but never advance the counter, so the first
 * allocated number would otherwise collide with a seeded one. Only ever *raises* the counter
 * (GREATEST), so it is safe to run repeatedly and after real documents exist.
 */
export async function seedDocumentSequences(ctx: SeedContext): Promise<void> {
  for (const src of SEQUENCE_SOURCES) {
    await ctx.ds.query(
      `UPDATE document_sequences s
         SET next_number = GREATEST(s.next_number, sub.maxn + 1),
             updated_at = now()
       FROM (
         SELECT COALESCE(
                  MAX((regexp_replace("${src.column}", '^.*-', ''))::int),
                  0
                ) AS maxn
           FROM "${src.table}"
          WHERE "${src.column}" ~ '-[0-9]+$'
       ) sub
       WHERE s.type = $1`,
      [src.type],
    );
    const [seq] = await ctx.ds.query<{ next_number: number }[]>(
      `SELECT next_number FROM document_sequences WHERE type = $1`,
      [src.type],
    );
    if (seq) {
      ctx.log(`Sequence '${src.type}' next number → ${seq.next_number}`);
    }
  }
}
