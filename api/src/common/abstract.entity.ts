import {
  CreateDateColumn,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export interface IAbstractEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * UUID primary key only. Records imported from Supabase keep their ids (research R1).
 * Use directly for tables that lack `created_at`/`updated_at` (e.g. `hr_weeks`, `payroll_items`)
 * and declare whichever timestamp columns the table does have.
 */
export abstract class BaseIdEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;
}

/**
 * UUID key plus timezone-aware timestamps maintained by TypeORM (replaces the
 * `update_updated_at_column` triggers). The default base for entities.
 */
export abstract class AbstractEntity
  extends BaseIdEntity
  implements IAbstractEntity
{
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
