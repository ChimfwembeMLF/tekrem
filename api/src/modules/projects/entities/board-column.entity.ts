import { Column, Entity } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';

/**
 * A user-defined column on a project's agile board (table `board_columns`).
 *
 * `colKey` is the stable slug stored in `tasks.status`; renaming a column changes
 * `name` only, so existing cards keep their place. `category` marks a column as the
 * backlog-entry start (`todo`), a working stage (`active`), or a completion stage
 * (`done`) so burndown/progress metrics stay accurate for custom workflows.
 */
@Entity({ name: 'board_columns' })
export class BoardColumnEntity extends AbstractEntity {
  @Column({ type: 'uuid' })
  projectId: string;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text' })
  colKey: string;

  @Column({ type: 'integer', default: 0 })
  position: number;

  /** 'todo' | 'active' | 'done' — semantics for metrics, not a hard enum. */
  @Column({ type: 'text', default: 'active' })
  category: string;

  @Column({ type: 'text', default: '#a1a1aa' })
  color: string;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string | null;
}
