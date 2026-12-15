import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Per-project, user-editable agile board columns. `tasks.status` becomes free-form text
 * (was the `tasks_status_enum`) so boards can define custom columns such as UAT or PROD;
 * 'backlog' stays reserved for the backlog view. Every existing project is seeded with the
 * five default columns, keyed to match the statuses tasks already hold.
 */
export class CreateBoardColumns1765200000000 implements MigrationInterface {
  name = 'CreateBoardColumns1765200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "board_columns" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "project_id" uuid NOT NULL,
        "name" text NOT NULL,
        "col_key" text NOT NULL,
        "position" integer NOT NULL DEFAULT 0,
        "category" text NOT NULL DEFAULT 'active',
        "color" text NOT NULL DEFAULT '#a1a1aa',
        "created_by" uuid,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_board_columns" PRIMARY KEY ("id"),
        CONSTRAINT "fk_board_columns_project" FOREIGN KEY ("project_id")
          REFERENCES "projects" ("id") ON DELETE CASCADE,
        CONSTRAINT "uq_board_columns_project_key" UNIQUE ("project_id", "col_key")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_board_columns_project" ON "board_columns" ("project_id")`,
    );

    // Seed the default workflow for every existing project (idempotent via the unique key).
    await queryRunner.query(`
      INSERT INTO "board_columns" ("project_id", "name", "col_key", "position", "category", "color")
      SELECT p.id, d.name, d.col_key, d.position, d.category, d.color
      FROM "projects" p
      CROSS JOIN (VALUES
        ('Todo', 'todo', 0, 'todo', '#a1a1aa'),
        ('In progress', 'in_progress', 1, 'active', '#f59e0b'),
        ('Review', 'review', 2, 'active', '#8b5cf6'),
        ('Blocked', 'blocked', 3, 'active', '#ef4444'),
        ('Done', 'done', 4, 'done', '#10b981')
      ) AS d(name, col_key, position, category, color)
      ON CONFLICT ("project_id", "col_key") DO NOTHING
    `);

    // tasks.status: enum -> free-form text so custom column keys are accepted.
    await queryRunner.query(
      `ALTER TABLE "tasks" ALTER COLUMN "status" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "tasks" ALTER COLUMN "status" TYPE text USING "status"::text`,
    );
    await queryRunner.query(
      `ALTER TABLE "tasks" ALTER COLUMN "status" SET DEFAULT 'todo'`,
    );
    await queryRunner.query(`DROP TYPE IF EXISTS "tasks_status_enum"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Recreate the enum and coerce any custom column keys back to a known value.
    await queryRunner.query(`
      CREATE TYPE "tasks_status_enum" AS ENUM
        ('backlog', 'todo', 'in_progress', 'blocked', 'review', 'done')
    `);
    await queryRunner.query(
      `ALTER TABLE "tasks" ALTER COLUMN "status" DROP DEFAULT`,
    );
    await queryRunner.query(`
      ALTER TABLE "tasks" ALTER COLUMN "status" TYPE "tasks_status_enum"
      USING (
        CASE
          WHEN "status" IN ('backlog', 'todo', 'in_progress', 'blocked', 'review', 'done')
          THEN "status"
          ELSE 'todo'
        END
      )::"tasks_status_enum"
    `);
    await queryRunner.query(
      `ALTER TABLE "tasks" ALTER COLUMN "status" SET DEFAULT 'todo'`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "board_columns"`);
  }
}
