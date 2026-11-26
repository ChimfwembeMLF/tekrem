import { businessTables, insertRow } from './fixtures/factories';
import { createTestApp, truncateAll, type TestApp } from './utils/test-app';

describe('test factories', () => {
  let t: TestApp;
  let tables: string[];

  beforeAll(async () => {
    t = await createTestApp();
    tables = await businessTables(t.dataSource);
  });
  beforeEach(() => truncateAll(t.dataSource));
  afterAll(() => t.close());

  it('covers all 40 business tables', () => {
    expect(tables).toHaveLength(40);
  });

  it('can insert a valid row into every business table', async () => {
    const failures: string[] = [];
    for (const table of tables) {
      try {
        const row = await insertRow(t.dataSource, table);
        expect(row.id).toBeDefined();
      } catch (error) {
        failures.push(`${table}: ${(error as Error).message}`);
      }
    }
    expect(failures).toEqual([]);
  });
});
