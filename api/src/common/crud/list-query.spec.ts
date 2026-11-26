import { BadRequestException } from '@nestjs/common';

import {
  buildListQuery,
  parseListQuery,
  type ListQueryOptions,
} from './list-query';

const options: ListQueryOptions = {
  columns: [
    'id',
    'name',
    'status',
    'clientId',
    'total',
    'dueDate',
    'archivedAt',
    'createdAt',
  ],
  searchColumns: ['name'],
  includes: {
    client: { foreignKey: 'clientId', table: 'clients', labelColumn: 'name' },
  },
  archivable: true,
  defaultSort: { column: 'createdAt', order: 'DESC' },
};

describe('parseListQuery', () => {
  it('applies defaults', () => {
    expect(parseListQuery({}, options)).toEqual({
      page: 1,
      take: 50,
      sort: 'createdAt',
      order: 'DESC',
      q: undefined,
      archived: 'false',
      fields: undefined,
      include: [],
      filters: [],
    });
  });

  it('parses paging, sort, search, fields and includes', () => {
    const query = parseListQuery(
      {
        page: '2',
        take: '1000',
        sort: 'name',
        order: 'asc',
        q: ' acme ',
        fields: 'id,name',
        include: 'client',
        archived: 'all',
      },
      options,
    );
    expect(query).toMatchObject({
      page: 2,
      take: 1000,
      sort: 'name',
      order: 'ASC',
      q: 'acme',
      fields: ['id', 'name'],
      include: ['client'],
      archived: 'all',
    });
  });

  it('parses equality, in, gte and lte filters (qs nested form)', () => {
    const query = parseListQuery(
      {
        status: 'sent',
        clientId: { in: 'a,b' },
        dueDate: { gte: '2026-01-01', lte: '2026-12-31' },
      },
      options,
    );
    expect(query.filters).toEqual([
      { column: 'status', op: 'eq', value: 'sent' },
      { column: 'clientId', op: 'in', value: ['a', 'b'] },
      { column: 'dueDate', op: 'gte', value: '2026-01-01' },
      { column: 'dueDate', op: 'lte', value: '2026-12-31' },
    ]);
  });

  it.each([
    [{ take: '1001' }, /take/],
    [{ take: '0' }, /take/],
    [{ page: 'x' }, /page/],
    [{ sort: 'password' }, /sort/],
    [{ order: 'sideways' }, /order/],
    [{ fields: 'id,secret' }, /fields/],
    [{ include: 'supplier' }, /include/],
    [{ archived: 'maybe' }, /archived/],
    [{ secret: 'x' }, /secret/],
    [{ status: { like: 'x' } }, /status/],
    [{ status: ['a', 'b'] }, /status/],
  ])('rejects %o with 400', (raw, message) => {
    expect(() =>
      parseListQuery(raw as Record<string, unknown>, options),
    ).toThrow(BadRequestException);
    expect(() =>
      parseListQuery(raw as Record<string, unknown>, options),
    ).toThrow(message);
  });
});

describe('buildListQuery', () => {
  const column = (name: string) =>
    `t.${name.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase())}`;

  it('hides archived rows by default and pages', () => {
    const spec = buildListQuery(
      parseListQuery({ page: '3', take: '20' }, options),
      options,
      column,
    );
    expect(spec.where).toEqual(['t.archived_at IS NULL']);
    expect(spec.skip).toBe(40);
    expect(spec.take).toBe(20);
    expect(spec.orderBy).toEqual({ column: 't.created_at', order: 'DESC' });
  });

  it('shows only archived rows with archived=true and all with archived=all', () => {
    expect(
      buildListQuery(
        parseListQuery({ archived: 'true' }, options),
        options,
        column,
      ).where,
    ).toEqual(['t.archived_at IS NOT NULL']);
    expect(
      buildListQuery(
        parseListQuery({ archived: 'all' }, options),
        options,
        column,
      ).where,
    ).toEqual([]);
  });

  it('builds parameterised filters and an escaped case-insensitive search', () => {
    const spec = buildListQuery(
      parseListQuery(
        {
          archived: 'all',
          status: 'sent',
          clientId: { in: 'a,b' },
          total: { gte: '10' },
          q: '50%_off',
        },
        options,
      ),
      options,
      column,
    );
    expect(spec.where).toEqual([
      't.status = :f0',
      't.client_id IN (:...f1)',
      't.total >= :f2',
      '(t.name::text ILIKE :q)',
    ]);
    expect(spec.params).toEqual({
      f0: 'sent',
      f1: ['a', 'b'],
      f2: '10',
      q: '%50\\%\\_off%',
    });
  });

  it('always selects id when projecting fields', () => {
    const spec = buildListQuery(
      parseListQuery({ fields: 'name' }, options),
      options,
      column,
    );
    expect(spec.select).toEqual(['t.id', 't.name']);
  });

  it('ignores archived handling on non-archivable resources', () => {
    const plain = { ...options, archivable: false };
    expect(
      buildListQuery(parseListQuery({}, plain), plain, column).where,
    ).toEqual([]);
  });
});
