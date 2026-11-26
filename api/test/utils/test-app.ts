import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import type { DataSource } from 'typeorm';
import { DataSource as DataSourceToken } from 'typeorm';

import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';

/**
 * Boots the real application against the disposable test database (`.env.test`).
 * Migrations run on first boot; call `truncateAll()` in `beforeEach` for isolation.
 */
export interface TestApp {
  app: INestApplication;
  dataSource: DataSource;
  close(): Promise<void>;
}

export async function createTestApp(
  configure: (builder: TestingModuleBuilder) => TestingModuleBuilder = (b) => b,
): Promise<TestApp> {
  if (process.env.NODE_ENV !== 'test') {
    throw new Error(
      'e2e tests must run with NODE_ENV=test (use npm run test:e2e)',
    );
  }
  const moduleRef = await configure(
    Test.createTestingModule({ imports: [AppModule] }),
  ).compile();
  const app = moduleRef.createNestApplication({ logger: ['error', 'warn'] });
  configureApp(app);
  await app.init();

  const dataSource = app.get(DataSourceToken);
  await dataSource.runMigrations({ transaction: 'each' });
  return { app, dataSource, close: () => app.close() };
}

/** Empties every table except the migrations log. */
export async function truncateAll(dataSource: DataSource): Promise<void> {
  const tables = await dataSource.query<{ tablename: string }[]>(
    "SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> 'migrations'",
  );
  if (tables.length > 0) {
    await dataSource.query(
      `TRUNCATE ${tables
        .map((t) => `"${t.tablename}"`)
        .join(', ')} RESTART IDENTITY CASCADE`,
    );
  }
}
