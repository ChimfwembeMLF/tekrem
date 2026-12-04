import { ForbiddenException, Logger, NotFoundException } from '@nestjs/common';
import {
  Brackets,
  DataSource,
  type EntityManager,
  type EntityTarget,
  type ObjectLiteral,
  type Repository,
  type SelectQueryBuilder,
} from 'typeorm';

import type { AccessContext } from '../access';
import { PageDto, PageMetaDto } from '../dtos';
import {
  buildListQuery,
  parseListQuery,
  type IncludeSpec,
  type ListQueryOptions,
  type SortOrder,
} from './list-query';
import {
  canCreate,
  readScope,
  rowAllows,
  type ActionRules,
  type ResourcePolicy,
} from './resource-policy';
import { allocateDocumentNumber } from '../../modules/documents/allocate';

export interface CrudResourceOptions<E> {
  entity: EntityTarget<E>;
  policy: ResourcePolicy;
  /** Properties searched by `q`. */
  searchColumns: readonly string[];
  includes?: Readonly<Record<string, IncludeSpec>>;
  defaultSort?: { column: string; order: SortOrder };
  /** Auto-assign a sequential reference number on create when `field` is empty. */
  documentNumber?: { type: string; field: string };
}

/**
 * Passed to every write hook. Hooks must use `manager` so their changes join the same
 * transaction (FR-013), and use `afterCommit` for side effects such as pushing notifications.
 */
export interface WriteContext {
  manager: EntityManager;
  access: AccessContext;
  afterCommit(callback: () => void | Promise<void>): void;
}

const ALIAS = 't';
/** Never accepted from clients; set by the database or the server. */
const SERVER_MANAGED = [
  'id',
  'createdAt',
  'updatedAt',
  'archivedAt',
  'createdBy',
];

type Row = ObjectLiteral & { id: string };

/**
 * Generic list/get/create/update/archive/restore/remove with access policies applied to every
 * query (replaces Supabase RLS) and every write inside a transaction. Domain services extend
 * this and override the hooks to enforce business rules (contracts/business-rules.md).
 */
export abstract class BaseCrudService<E extends Row> {
  protected readonly logger: Logger;

  protected constructor(
    protected readonly dataSource: DataSource,
    protected readonly options: CrudResourceOptions<E>,
  ) {
    this.logger = new Logger(this.constructor.name);
  }

  get policy(): ResourcePolicy {
    return this.options.policy;
  }

  protected get repository(): Repository<E> {
    return this.dataSource.getRepository(this.options.entity);
  }

  private hasColumn(property: string): boolean {
    return Boolean(
      this.repository.metadata.findColumnWithPropertyName(property),
    );
  }

  /** Query options derived from the entity's mapped columns (the allow-list). */
  get listQueryOptions(): ListQueryOptions {
    const columns = this.repository.metadata.columns.map(
      (column) => column.propertyName,
    );
    return {
      columns,
      searchColumns: this.options.searchColumns,
      includes: this.options.includes,
      archivable: this.hasColumn('archivedAt'),
      defaultSort:
        this.options.defaultSort ??
        (columns.includes('createdAt')
          ? { column: 'createdAt', order: 'DESC' }
          : { column: 'id', order: 'ASC' }),
    };
  }

  // ---------------------------------------------------------------- reads

  async list(
    rawQuery: Record<string, unknown>,
    access: AccessContext,
  ): Promise<PageDto<E>> {
    const options = this.listQueryOptions;
    const query = parseListQuery(rawQuery, options);
    const spec = buildListQuery(
      query,
      options,
      (property) => `${ALIAS}.${property}`,
    );

    const qb = this.scopedQuery(
      access,
      this.repository.createQueryBuilder(ALIAS),
    );
    if (spec.select) {
      qb.select(spec.select);
    }
    spec.where.forEach((condition) => qb.andWhere(condition));
    qb.setParameters(spec.params)
      .orderBy(spec.orderBy.column, spec.orderBy.order)
      .addOrderBy(`${ALIAS}.id`, 'ASC')
      .skip(spec.skip)
      .take(spec.take);

    const [rows, itemCount] = await qb.getManyAndCount();
    await this.attachIncludes(rows, query.include);
    return new PageDto(
      rows,
      new PageMetaDto({ itemCount, pageOptionsDto: query }),
    );
  }

  /** One record, or 404 when it does not exist or is not visible to the caller. */
  async get(id: string, access: AccessContext, include?: string): Promise<E> {
    // Validates `include` exactly like the list endpoint (400 on unknown relations).
    const { include: relations } = parseListQuery(
      { include },
      this.listQueryOptions,
    );
    const row = await this.findVisible(id, access);
    await this.attachIncludes([row], relations);
    return row;
  }

  // ---------------------------------------------------------------- writes

  async create(values: Partial<E>, access: AccessContext): Promise<E> {
    const data = this.stripServerManaged(values);
    if (!canCreate(this.policy, access, data)) {
      throw new ForbiddenException('You are not allowed to create this record');
    }
    if (this.hasColumn('createdBy')) {
      Object.assign(data, { createdBy: access.userId });
    }
    const ownerColumn = this.policy.ownerColumn;
    if (
      ownerColumn &&
      ownerColumn !== 'createdBy' &&
      this.hasColumn(ownerColumn)
    ) {
      Object.assign(data, { [ownerColumn]: access.userId });
    }
    return this.inTransaction(access, async (write) => {
      const doc = this.options.documentNumber;
      if (doc && !(data as Record<string, unknown>)[doc.field]) {
        (data as Record<string, unknown>)[doc.field] =
          await allocateDocumentNumber(write.manager, doc.type);
      }
      await this.beforeCreate(data, write);
      const saved = await write.manager.save(this.repository.create(data as E));
      await this.afterCreate(saved, write);
      return this.reload(saved.id, write.manager);
    });
  }

  async update(
    id: string,
    values: Partial<E>,
    access: AccessContext,
  ): Promise<E> {
    const changes = this.stripServerManaged(values);
    return this.mutateRow(
      id,
      access,
      this.policy.update,
      async (before, write) => {
        await this.beforeUpdate(before, changes, write);
        await write.manager.update(
          this.options.entity,
          { id },
          changes as never,
        );
        const after = await this.reload(id, write.manager);
        await this.afterUpdate(before, after, write);
        return after;
      },
    );
  }

  archive(id: string, access: AccessContext): Promise<E> {
    return this.setArchived(id, access, new Date());
  }

  restore(id: string, access: AccessContext): Promise<E> {
    return this.setArchived(id, access, null);
  }

  async remove(id: string, access: AccessContext): Promise<void> {
    await this.mutateRow(
      id,
      access,
      this.policy.remove,
      async (before, write) => {
        await this.beforeRemove(before, write);
        await write.manager.delete(this.options.entity, { id });
        await this.afterRemove(before, write);
      },
    );
  }

  // ---------------------------------------------------------------- hooks (business rules)

  /* eslint-disable @typescript-eslint/no-unused-vars -- hooks are overridden by subclasses */
  protected async beforeCreate(
    values: Partial<E>,
    write: WriteContext,
  ): Promise<void> {}
  protected async afterCreate(created: E, write: WriteContext): Promise<void> {}
  protected async beforeUpdate(
    before: E,
    changes: Partial<E>,
    write: WriteContext,
  ): Promise<void> {}
  protected async afterUpdate(
    before: E,
    after: E,
    write: WriteContext,
  ): Promise<void> {}
  protected async beforeRemove(row: E, write: WriteContext): Promise<void> {}
  protected async afterRemove(row: E, write: WriteContext): Promise<void> {}
  /* eslint-enable @typescript-eslint/no-unused-vars */

  // ---------------------------------------------------------------- internals

  /**
   * Runs `work` in one transaction. Callbacks registered with `afterCommit` run only after
   * a successful commit, so nothing is announced for changes that were rolled back.
   */
  protected async inTransaction<T>(
    access: AccessContext,
    work: (write: WriteContext) => Promise<T>,
  ): Promise<T> {
    const callbacks: (() => void | Promise<void>)[] = [];
    const result = await this.dataSource.transaction((manager) =>
      work({
        manager,
        access,
        afterCommit: (callback) => callbacks.push(callback),
      }),
    );
    for (const callback of callbacks) {
      try {
        await callback();
      } catch (error) {
        this.logger.error(
          'afterCommit callback failed',
          error instanceof Error ? error.stack : error,
        );
      }
    }
    return result;
  }

  /** Applies the read policy (former RLS SELECT policies) to a query. */
  protected scopedQuery(
    access: AccessContext,
    qb: SelectQueryBuilder<E>,
  ): SelectQueryBuilder<E> {
    const scope = readScope(this.policy, access);
    if (scope.kind === 'denied') {
      throw new ForbiddenException('You are not allowed to view these records');
    }
    if (scope.kind === 'filtered') {
      qb.andWhere(
        new Brackets((or) => {
          scope.conditions.forEach((condition, index) => {
            const param = `scope${index}`;
            const column = `${ALIAS}.${condition.column}`;
            if ('equals' in condition) {
              or.orWhere(`${column} = :${param}`, {
                [param]: condition.equals,
              });
            } else if (condition.anyOf.length === 0) {
              or.orWhere('1 = 0');
            } else {
              or.orWhere(`${column} IN (:...${param})`, {
                [param]: condition.anyOf,
              });
            }
          });
        }),
      );
    }
    return qb;
  }

  protected async findVisible(
    id: string,
    access: AccessContext,
    manager?: EntityManager,
    lock = false,
  ): Promise<E> {
    const repository = manager
      ? manager.getRepository(this.options.entity)
      : this.repository;
    const qb = this.scopedQuery(
      access,
      repository.createQueryBuilder(ALIAS),
    ).andWhere(`${ALIAS}.id = :id`, { id });
    if (lock) {
      // Serialises concurrent writes to the same row so derived values stay correct.
      qb.setLock('pessimistic_write');
    }
    const row = await qb.getOne();
    if (!row) {
      throw new NotFoundException('Record not found');
    }
    return row;
  }

  private async mutateRow<T>(
    id: string,
    access: AccessContext,
    rules: ActionRules,
    work: (before: E, write: WriteContext) => Promise<T>,
  ): Promise<T> {
    return this.inTransaction(access, async (write) => {
      const before = await this.findVisible(id, access, write.manager, true);
      if (!rowAllows(rules, this.policy, access, before)) {
        throw new ForbiddenException(
          'You are not allowed to change this record',
        );
      }
      return work(before, write);
    });
  }

  private async setArchived(
    id: string,
    access: AccessContext,
    archivedAt: Date | null,
  ): Promise<E> {
    if (!this.hasColumn('archivedAt')) {
      throw new NotFoundException('This record type cannot be archived');
    }
    return this.mutateRow(
      id,
      access,
      this.policy.archive,
      async (before, write) => {
        const changes = { archivedAt } as unknown as Partial<E>;
        await this.beforeUpdate(before, changes, write);
        await write.manager.update(
          this.options.entity,
          { id },
          changes as never,
        );
        const after = await this.reload(id, write.manager);
        await this.afterUpdate(before, after, write);
        return after;
      },
    );
  }

  private reload(id: string, manager: EntityManager): Promise<E> {
    return manager
      .getRepository(this.options.entity)
      .findOneByOrFail({ id } as never);
  }

  private stripServerManaged(values: Partial<E>): Partial<E> {
    const data: Record<string, unknown> = { ...values };
    for (const key of SERVER_MANAGED) {
      delete data[key];
    }
    return data as Partial<E>;
  }

  /** Adds `{ id, name }` objects for requested relations (e.g. `client`), in one query each. */
  private async attachIncludes(rows: E[], include: string[]): Promise<void> {
    for (const name of include) {
      const spec = this.options.includes?.[name];
      if (!spec || rows.length === 0) {
        continue;
      }
      const ids = [
        ...new Set(
          rows
            .map((row) => row[spec.foreignKey])
            .filter((id): id is string => !!id),
        ),
      ];
      const related = ids.length
        ? await this.dataSource.query<{ id: string; name: string }[]>(
            `SELECT id, "${spec.labelColumn}" AS name FROM "${spec.table}" WHERE id = ANY($1)`,
            [ids],
          )
        : [];
      const byId = new Map(related.map((item) => [item.id, item]));
      for (const row of rows) {
        Object.assign(row, { [name]: byId.get(row[spec.foreignKey]) ?? null });
      }
    }
  }
}
