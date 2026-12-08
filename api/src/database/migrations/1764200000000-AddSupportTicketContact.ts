import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Anonymous/embedded support intake: capture the submitter's contact details and which system
 * the ticket came from, since a public ticket may not link to a client account.
 */
export class AddSupportTicketContact1764200000000 implements MigrationInterface {
  name = 'AddSupportTicketContact1764200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "support_tickets"
        ADD COLUMN IF NOT EXISTS "contact_name" text,
        ADD COLUMN IF NOT EXISTS "contact_email" text,
        ADD COLUMN IF NOT EXISTS "source" text
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "support_tickets"
        DROP COLUMN IF EXISTS "contact_name",
        DROP COLUMN IF EXISTS "contact_email",
        DROP COLUMN IF EXISTS "source"
    `);
  }
}
