import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Project team membership (table `project_members`): one row per user per project, with a role
 * and optional allocation. Each existing project's manager is seeded as the `lead`.
 */
export class CreateProjectMembers1765300000000 implements MigrationInterface {
  name = 'CreateProjectMembers1765300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "project_members" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "project_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "role" text NOT NULL DEFAULT 'member',
        "allocation_pct" integer,
        "notes" text,
        "created_by" uuid,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_project_members" PRIMARY KEY ("id"),
        CONSTRAINT "fk_project_members_project" FOREIGN KEY ("project_id")
          REFERENCES "projects" ("id") ON DELETE CASCADE,
        CONSTRAINT "fk_project_members_user" FOREIGN KEY ("user_id")
          REFERENCES "users" ("id") ON DELETE CASCADE,
        CONSTRAINT "uq_project_members_project_user" UNIQUE ("project_id", "user_id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_project_members_project" ON "project_members" ("project_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_project_members_user" ON "project_members" ("user_id")`,
    );

    // Seed each project's manager as the lead (idempotent via the unique key).
    await queryRunner.query(`
      INSERT INTO "project_members" ("project_id", "user_id", "role", "created_by")
      SELECT p.id, p.manager_id, 'lead', p.manager_id
      FROM "projects" p
      WHERE p.manager_id IS NOT NULL
      ON CONFLICT ("project_id", "user_id") DO NOTHING
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "project_members"`);
  }
}
