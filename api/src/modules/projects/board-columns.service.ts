import { BadRequestException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import {
  BaseCrudService,
  type ResourcePolicy,
  type WriteContext,
} from '../../common/crud';
import { BoardColumnEntity } from './entities/board-column.entity';
import { TaskEntity } from './entities/task.entity';

/** board_columns: staff manage the board's workflow stages (resources.md). */
export const BOARD_COLUMN_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['staff'],
  archive: 'none',
};

/** Reserved status that is never a board column (the backlog view). */
const BACKLOG = 'backlog';

function slugify(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return slug || 'column';
}

@Injectable()
export class BoardColumnsService extends BaseCrudService<BoardColumnEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: BoardColumnEntity,
      policy: BOARD_COLUMN_POLICY,
      searchColumns: ['name'],
      defaultSort: { column: 'position', order: 'ASC' },
    });
  }

  /** Generate a project-unique slug and append the column at the end of the board. */
  protected async beforeCreate(
    values: Partial<BoardColumnEntity>,
    write: WriteContext,
  ): Promise<void> {
    const repo = write.manager.getRepository(BoardColumnEntity);
    const projectId = values.projectId!;
    const base = slugify(values.colKey || values.name || 'column');
    let key = base;
    for (let n = 2; await repo.findOneBy({ projectId, colKey: key }); n += 1) {
      key = `${base}_${n}`;
    }
    values.colKey = key;

    if (values.position == null) {
      const row = await repo
        .createQueryBuilder('c')
        .select('COALESCE(MAX(c.position), -1)', 'max')
        .where('c.projectId = :projectId', { projectId })
        .getRawOne<{ max: string }>();
      values.position = Number(row?.max ?? -1) + 1;
    }
  }

  /** Never orphan cards: a board keeps ≥1 column, and a deleted column's cards go to the backlog. */
  protected async beforeRemove(
    row: BoardColumnEntity,
    write: WriteContext,
  ): Promise<void> {
    const remaining = await write.manager.countBy(BoardColumnEntity, {
      projectId: row.projectId,
    });
    if (remaining <= 1) {
      throw new BadRequestException('A board must keep at least one column');
    }
    await write.manager.update(
      TaskEntity,
      { projectId: row.projectId, status: row.colKey },
      { status: BACKLOG },
    );
  }
}
