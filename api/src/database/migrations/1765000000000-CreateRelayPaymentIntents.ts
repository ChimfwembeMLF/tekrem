import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Maps Relay invoices (mobile-money collection) back to Tekrem invoices so the paid webhook can be
 * reconciled. `relay_reference` is unique to guard against double-crediting on webhook retries.
 */
export class CreateRelayPaymentIntents1765000000000
  implements MigrationInterface
{
  name = 'CreateRelayPaymentIntents1765000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "relay_payment_intents" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "invoice_id" uuid NOT NULL,
        "relay_reference" text NOT NULL,
        "relay_invoice_id" text,
        "amount_minor" integer NOT NULL,
        "currency" text NOT NULL,
        "qr_url" text,
        "status" text NOT NULL DEFAULT 'open',
        "transaction_id" text,
        "created_by" uuid,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_relay_payment_intents" PRIMARY KEY ("id"),
        CONSTRAINT "uq_relay_payment_intents_reference" UNIQUE ("relay_reference")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_relay_payment_intents_invoice" ON "relay_payment_intents" ("invoice_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "relay_payment_intents"`);
  }
}
