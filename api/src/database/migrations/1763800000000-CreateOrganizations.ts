import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Tenant-wide organization settings. Creates the `organizations` table and seeds one row so the
 * single-tenant app always has a "current organization" to read and edit.
 */
export class CreateOrganizations1763800000000 implements MigrationInterface {
  name = 'CreateOrganizations1763800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "organizations" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "name" text NOT NULL,
        "trading_name" text,
        "logo_url" text,
        "email" text,
        "phone" text,
        "website" text,
        "address_line" text,
        "city" text,
        "country" text DEFAULT 'Zambia',
        "tpin" text,
        "vat_number" text,
        "currency" text NOT NULL DEFAULT 'ZMW',
        "vat_rate" numeric NOT NULL DEFAULT 16,
        "prices_include_vat" boolean NOT NULL DEFAULT false,
        "payment_terms_days" integer NOT NULL DEFAULT 14,
        "quote_validity_days" integer NOT NULL DEFAULT 30,
        "invoice_footer" text,
        "fiscal_year_start_month" integer NOT NULL DEFAULT 1,
        "updated_by" uuid,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(
      `INSERT INTO "organizations" ("name") VALUES ('Tekrem Innovation Solutions')`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "organizations"`);
  }
}
