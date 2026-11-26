import { BadRequestException } from '@nestjs/common';

/**
 * List query for every resource (contracts/api-conventions.md § List query). Parsed from the
 * raw `req.query` so that dynamic filter keys survive (the global ValidationPipe would strip
 * them from a DTO), and validated against the resource's columns.
 */

export const MAX_TAKE = 1000;
export const DEFAULT_TAKE = 50;

export type SortOrder = 'ASC' | 'DESC';
export type ArchivedFilter = 'false' | 'true' | 'all';
export type FilterOp = 'eq' | 'in' | 'gte' | 'lte';

export interface Filter {
  column: string;
  op: FilterOp;
  value: string | string[];
}

export interface IncludeSpec {
  /** Property on this entity holding the related id, e.g. `clientId`. */
  foreignKey: string;
  /** Related table name, e.g. `clients`. */
  table: string;
  /** Column of the related table returned as `name`. */
  labelColumn: string;
}

export interface ListQueryOptions {
  /** Entity property names that may be selected, sorted and filtered. */
  columns: readonly string[];
  /** Properties searched by `q` (case-insensitive, OR-ed). */
  searchColumns: readonly string[];
  includes?: Readonly<Record<string, IncludeSpec>>;
  archivable: boolean;
  defaultSort: { column: string; order: SortOrder };
}

export interface ListQuery {
  page: number;
  take: number;
  sort: string;
  order: SortOrder;
  q: string | undefined;
  archived: ArchivedFilter;
  fields: string[] | undefined;
  include: string[];
  filters: Filter[];
}

const RESERVED = new Set([
  'page',
  'take',
  'sort',
  'order',
  'q',
  'archived',
  'fields',
  'include',
]);
const OPS: readonly FilterOp[] = ['in', 'gte', 'lte'];

function fail(message: string): never {
  throw new BadRequestException(message);
}

function asString(name: string, value: unknown): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== 'string') {
    fail(`${name} must be a single value`);
  }
  return value;
}

function asInt(
  name: string,
  value: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  const raw = asString(name, value);
  if (raw === undefined) {
    return fallback;
  }
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    fail(`${name} must be an integer between ${min} and ${max}`);
  }
  return parsed;
}

function asList(name: string, value: unknown): string[] | undefined {
  const raw = asString(name, value);
  return raw === undefined
    ? undefined
    : raw
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
}

export function parseListQuery(
  raw: Record<string, unknown>,
  options: ListQueryOptions,
): ListQuery {
  const columns = new Set(options.columns);

  const sort = asString('sort', raw.sort) ?? options.defaultSort.column;
  if (!columns.has(sort)) {
    fail(`sort must be one of: ${options.columns.join(', ')}`);
  }

  const orderRaw = asString('order', raw.order)?.toUpperCase();
  if (orderRaw !== undefined && orderRaw !== 'ASC' && orderRaw !== 'DESC') {
    fail('order must be ASC or DESC');
  }
  const order: SortOrder =
    (orderRaw as SortOrder | undefined) ?? options.defaultSort.order;

  const archived = (asString('archived', raw.archived) ??
    'false') as ArchivedFilter;
  if (!['false', 'true', 'all'].includes(archived)) {
    fail('archived must be false, true or all');
  }

  const fields = asList('fields', raw.fields);
  const unknownField = fields?.find((field) => !columns.has(field));
  if (unknownField) {
    fail(`fields contains an unknown column: ${unknownField}`);
  }

  const include = asList('include', raw.include) ?? [];
  const unknownInclude = include.find((name) => !options.includes?.[name]);
  if (unknownInclude) {
    fail(`include contains an unknown relation: ${unknownInclude}`);
  }

  const filters: Filter[] = [];
  for (const [key, value] of Object.entries(raw)) {
    if (RESERVED.has(key)) {
      continue;
    }
    if (!columns.has(key)) {
      fail(`unknown filter: ${key}`);
    }
    if (typeof value === 'string') {
      filters.push({ column: key, op: 'eq', value });
      continue;
    }
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      fail(`filter ${key} must be a single value or one of ${OPS.join(', ')}`);
    }
    for (const [op, opValue] of Object.entries(
      value as Record<string, unknown>,
    )) {
      if (!OPS.includes(op as FilterOp) || typeof opValue !== 'string') {
        fail(
          `filter ${key}[${op}] is not supported; use one of ${OPS.join(', ')}`,
        );
      }
      filters.push({
        column: key,
        op: op as FilterOp,
        value: op === 'in' ? asList(key, opValue) ?? [] : opValue,
      });
    }
  }

  const q = asString('q', raw.q)?.trim();

  return {
    page: asInt('page', raw.page, 1, 1, Number.MAX_SAFE_INTEGER),
    take: asInt('take', raw.take, DEFAULT_TAKE, 1, MAX_TAKE),
    sort,
    order,
    q: q ? q : undefined,
    archived,
    fields,
    include,
    filters,
  };
}

/** Database-agnostic description of the SQL a list query needs. */
export interface ListQuerySpec {
  select: string[] | undefined;
  where: string[];
  params: Record<string, unknown>;
  orderBy: { column: string; order: SortOrder };
  skip: number;
  take: number;
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

/**
 * Turns a parsed query into SQL fragments. `column` maps an entity property to a qualified
 * column expression (e.g. `clientId` → `t.client_id`); all values are bound parameters.
 */
export function buildListQuery(
  query: ListQuery,
  options: ListQueryOptions,
  column: (property: string) => string,
): ListQuerySpec {
  const where: string[] = [];
  const params: Record<string, unknown> = {};

  if (options.archivable && query.archived !== 'all') {
    where.push(
      `${column('archivedAt')} IS ${
        query.archived === 'true' ? 'NOT ' : ''
      }NULL`,
    );
  }

  query.filters.forEach((filter, index) => {
    const name = `f${index}`;
    const expression = column(filter.column);
    params[name] = filter.value;
    if (filter.op === 'in') {
      where.push(`${expression} IN (:...${name})`);
    } else {
      const operator =
        filter.op === 'gte' ? '>=' : filter.op === 'lte' ? '<=' : '=';
      where.push(`${expression} ${operator} :${name}`);
    }
  });

  if (query.q && options.searchColumns.length > 0) {
    params.q = `%${escapeLike(query.q)}%`;
    where.push(
      `(${options.searchColumns
        .map((name) => `${column(name)}::text ILIKE :q`)
        .join(' OR ')})`,
    );
  }

  return {
    select: query.fields
      ? [
          column('id'),
          ...query.fields.filter((field) => field !== 'id').map(column),
        ]
      : undefined,
    where,
    params,
    orderBy: { column: column(query.sort), order: query.order },
    skip: (query.page - 1) * query.take,
    take: query.take,
  };
}
