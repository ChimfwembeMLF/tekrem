import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Per-project documentation pages (a wiki tree). `parent_id` nests pages; deleting a
 * parent cascades to its children. `content` holds Markdown.
 */
export class CreateProjectDocuments1765100000000 implements MigrationInterface {
  name = 'CreateProjectDocuments1765100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "project_documents" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "project_id" uuid NOT NULL,
        "parent_id" uuid,
        "title" text NOT NULL DEFAULT 'Untitled',
        "content" text,
        "position" integer NOT NULL DEFAULT 0,
        "created_by" uuid,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_project_documents" PRIMARY KEY ("id"),
        CONSTRAINT "fk_project_documents_parent" FOREIGN KEY ("parent_id")
          REFERENCES "project_documents" ("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_project_documents_project" ON "project_documents" ("project_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_project_documents_parent" ON "project_documents" ("parent_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "project_documents"`);
  }
}
