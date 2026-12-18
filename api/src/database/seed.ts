import 'reflect-metadata';

import dataSource from './data-source';
import { SEEDERS, SEED_PASSWORD, type SeedContext } from './seeders';

/**
 * Development/demo seed for the whole ERP. Runs every domain seeder in dependency order; each is
 * idempotent (it guards on an empty table or upserts), so this is safe to run repeatedly and will
 * fill in any module that is still empty. Run with `npm run seed`.
 *
 * DEV/DEMO ONLY — these accounts share one known password; remove them before production.
 */
async function main(): Promise<void> {
  await dataSource.initialize();

  const ctx: SeedContext = {
    ds: dataSource,
    log: (message) => console.log(`  • ${message}`),
  };

  console.log('Seeding Tekrem ERP…\n');
  for (const seeder of SEEDERS) {
    console.log(`[${seeder.name}]`);
    await seeder.run(ctx);
  }

  console.log(
    `\n✅ Seed complete. Sign-in password for all seed accounts: ${SEED_PASSWORD}`,
  );
  console.log('   Admin: admin@tekrem.test (super admin + managing director)');
  await dataSource.destroy();
}

main().catch(async (error) => {
  console.error(error);
  try {
    await dataSource.destroy();
  } catch {
    /* ignore */
  }
  process.exit(1);
});
