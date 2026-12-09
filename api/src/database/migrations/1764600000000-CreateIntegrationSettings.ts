import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Admin-configurable integration settings (SMS, email, AI, Google). Secret values are stored
 * encrypted; a missing key falls back to the matching environment variable.
 */
export class CreateIntegrationSettings1764600000000
  implements MigrationInterface
{
  name = 'CreateIntegrationSettings1764600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "integration_settings" (
        "key" text NOT NULL,
        "value" text,
        "updated_by" uuid,
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_integration_settings" PRIMARY KEY ("key")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "integration_settings"`);
  }
}
