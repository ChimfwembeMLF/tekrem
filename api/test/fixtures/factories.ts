import { randomUUID } from 'crypto';
import type { DataSource } from 'typeorm';

/**
 * Schema-driven test data. Reads the live schema (required columns, foreign keys, enum labels)
 * so every one of the 40 business tables can get a valid row without hand-written fixtures.
 * Tables whose CHECK constraints need specific values are covered by OVERRIDES.
 */

interface ColumnInfo {
  name: string;
  dataType: string;
  udtName: string;
  required: boolean;
}

interface ForeignKey {
  column: string;
  table: string;
}

interface TableInfo {
  columns: ColumnInfo[];
  foreignKeys: ForeignKey[];
}

type Row = Record<string, unknown> & { id: string };

/** Values (snake_case) that satisfy table CHECK / UNIQUE constraints; functions run per row. */
const OVERRIDES: Record<string, Record<string, unknown | (() => unknown)>> = {
  // CHECK (kind IN ('salary','statutory','manual'))
  finance_ledger: { kind: 'manual' },
  // UNIQUE (period): one payroll run per month
  payroll_runs: { period: () => nextPeriod() },
};

let periodOffset = 0;
function nextPeriod(): string {
  periodOffset += 1;
  const date = new Date(Date.UTC(2020, periodOffset, 1));
  return date.toISOString().slice(0, 10);
}

const cache = new WeakMap<DataSource, Map<string, TableInfo>>();
let sequence = 0;

async function tableInfo(
  dataSource: DataSource,
  table: string,
): Promise<TableInfo> {
  let tables = cache.get(dataSource);
  if (!tables) {
    tables = new Map();
    cache.set(dataSource, tables);
  }
  const cached = tables.get(table);
  if (cached) {
    return cached;
  }
  const columns = await dataSource.query<
    {
      column_name: string;
      data_type: string;
      udt_name: string;
      is_nullable: string;
      column_default: string | null;
    }[]
  >(
    `SELECT column_name, data_type, udt_name, is_nullable, column_default
       FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = $1
      ORDER BY ordinal_position`,
    [table],
  );
  if (columns.length === 0) {
    throw new Error(`Unknown table ${table}`);
  }
  const foreignKeys = await dataSource.query<
    { column: string; table: string }[]
  >(
    `SELECT a.attname AS column, c.confrelid::regclass::text AS table
       FROM pg_constraint c
       JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
      WHERE c.contype = 'f' AND c.conrelid = $1::regclass`,
    [`public.${table}`],
  );
  const info: TableInfo = {
    columns: columns.map((column) => ({
      name: column.column_name,
      dataType: column.data_type,
      udtName: column.udt_name,
      required: column.is_nullable === 'NO' && column.column_default === null,
    })),
    foreignKeys: foreignKeys.map((fk) => ({
      column: fk.column,
      table: fk.table.replace(/^public\./, ''),
    })),
  };
  tables.set(table, info);
  return info;
}

async function enumLabel(
  dataSource: DataSource,
  udtName: string,
): Promise<string> {
  const [row] = await dataSource.query<{ label: string }[]>(
    `SELECT e.enumlabel AS label FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
      WHERE t.typname = $1 ORDER BY e.enumsortorder LIMIT 1`,
    [udtName],
  );
  return row.label;
}

async function sampleValue(
  dataSource: DataSource,
  column: ColumnInfo,
): Promise<unknown> {
  sequence += 1;
  switch (column.dataType) {
    case 'text':
    case 'character varying':
    case 'character':
    case 'citext':
      return `test-${column.name}-${sequence}`;
    case 'uuid':
      return randomUUID();
    case 'integer':
    case 'smallint':
    case 'bigint':
    case 'numeric':
    case 'double precision':
    case 'real':
      return 1;
    case 'boolean':
      return false;
    case 'date':
      return '2026-01-15';
    case 'timestamp with time zone':
    case 'timestamp without time zone':
      return new Date('2026-01-15T09:00:00Z');
    case 'jsonb':
    case 'json':
      return {};
    case 'ARRAY':
      return [];
    case 'USER-DEFINED':
      return column.udtName === 'citext'
        ? `test-${column.name}-${sequence}@example.test`
        : enumLabel(dataSource, column.udtName);
    default:
      throw new Error(
        `No sample value for ${column.name} (${column.dataType})`,
      );
  }
}

/**
 * Values for every required column of `table` (snake_case keys), creating FK parents.
 * Optional FK columns are left null unless overridden.
 */
export async function requiredValues(
  dataSource: DataSource,
  table: string,
  overrides: Record<string, unknown> = {},
): Promise<Record<string, unknown>> {
  const info = await tableInfo(dataSource, table);
  const values: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(OVERRIDES[table] ?? {})) {
    values[name] =
      typeof value === 'function' ? (value as () => unknown)() : value;
  }
  Object.assign(values, overrides);
  for (const column of info.columns) {
    if (!column.required || column.name in values) {
      continue;
    }
    const foreignKey = info.foreignKeys.find((fk) => fk.column === column.name);
    values[column.name] = foreignKey
      ? (await insertRow(dataSource, foreignKey.table)).id
      : await sampleValue(dataSource, column);
  }
  return values;
}

/** Inserts a valid row (plus any FK parents) and returns it as stored. */
export async function insertRow(
  dataSource: DataSource,
  table: string,
  overrides: Record<string, unknown> = {},
): Promise<Row> {
  const values = await requiredValues(dataSource, table, overrides);
  const names = Object.keys(values);
  const sql =
    names.length === 0
      ? `INSERT INTO "${table}" DEFAULT VALUES RETURNING *`
      : `INSERT INTO "${table}" (${names.map((name) => `"${name}"`).join(', ')})
         VALUES (${names
           .map((_n, index) => `$${index + 1}`)
           .join(', ')}) RETURNING *`;
  const params = names.map((name) => {
    const value = values[name];
    return value !== null &&
      typeof value === 'object' &&
      !(value instanceof Date) &&
      !Array.isArray(value)
      ? JSON.stringify(value)
      : value;
  });
  const [row] = await dataSource.query<Row[]>(sql, params);
  return row;
}

const camel = (name: string) =>
  name.replace(/_([a-z])/g, (_m, char: string) => char.toUpperCase());

/** A camelCase API create payload with the required fields (FK parents are inserted). */
export async function createPayload(
  dataSource: DataSource,
  table: string,
  overrides: Record<string, unknown> = {},
): Promise<Record<string, unknown>> {
  const values = await requiredValues(dataSource, table);
  const payload: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(values)) {
    payload[camel(name)] = value instanceof Date ? value.toISOString() : value;
  }
  return { ...payload, ...overrides };
}

/** The 40 business tables (identity tables are created through the auth helpers). */
export async function businessTables(
  dataSource: DataSource,
): Promise<string[]> {
  const rows = await dataSource.query<{ tablename: string }[]>(
    `SELECT tablename FROM pg_tables WHERE schemaname = 'public'
       AND tablename NOT IN ('migrations', 'users', 'user_roles', 'sessions', 'email_verifications')
     ORDER BY tablename`,
  );
  return rows.map((row) => row.tablename);
}
