import type { SeedContext } from './helpers';
import { seedOrganization, seedUsers } from './core.seed';
import { seedCrm } from './crm.seed';
import { seedInventory } from './inventory.seed';
import { seedProcurement } from './procurement.seed';
import { seedSales } from './sales.seed';
import { seedProjects } from './projects.seed';
import { seedFinance } from './finance.seed';
import { seedProduction } from './production.seed';
import { seedHr } from './hr.seed';
import { seedPayroll } from './payroll.seed';
import {
  seedApprovals,
  seedAssets,
  seedDocumentSequences,
  seedHolidays,
  seedSupport,
} from './misc.seed';

/**
 * Every seeder, in dependency order. Each is idempotent (guards on an empty table / upserts),
 * so the whole list is safe to run repeatedly and to extend. Later seeders resolve the ids they
 * need (users, clients, projects…) from the database, so earlier ones must run first.
 */
export const SEEDERS: ReadonlyArray<{
  name: string;
  run: (ctx: SeedContext) => Promise<void>;
}> = [
  { name: 'users', run: seedUsers },
  { name: 'organization', run: seedOrganization },
  { name: 'crm', run: seedCrm },
  { name: 'inventory', run: seedInventory },
  { name: 'procurement', run: seedProcurement },
  { name: 'sales', run: seedSales },
  { name: 'projects', run: seedProjects },
  { name: 'finance', run: seedFinance },
  { name: 'production', run: seedProduction },
  { name: 'hr', run: seedHr },
  { name: 'payroll', run: seedPayroll },
  { name: 'support', run: seedSupport },
  { name: 'assets', run: seedAssets },
  { name: 'holidays', run: seedHolidays },
  { name: 'approvals', run: seedApprovals },
  // Must run last: aligns document-number counters with the records seeded above.
  { name: 'document-sequences', run: seedDocumentSequences },
];

export type { SeedContext } from './helpers';
export { SEED_PASSWORD } from './helpers';
