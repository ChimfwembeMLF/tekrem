import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Sequential document numbering (replaces the client's random `docNumber`). */
export class CreateDocumentSequences1764000000000 implements MigrationInterface {
  name = 'CreateDocumentSequences1764000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "document_sequences" (
        "type" text PRIMARY KEY,
        "prefix" text NOT NULL,
        "padding" integer NOT NULL DEFAULT 4,
        "next_number" integer NOT NULL DEFAULT 1,
        "reset_yearly" boolean NOT NULL DEFAULT true,
        "year" integer NOT NULL,
        "updated_by" uuid,
        "updated_at" timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`
      INSERT INTO "document_sequences" ("type", "prefix", "year") VALUES
        ('quote', 'QT', EXTRACT(YEAR FROM now())),
        ('invoice', 'INV', EXTRACT(YEAR FROM now())),
        ('purchase_order', 'PO', EXTRACT(YEAR FROM now())),
        ('production_job', 'JOB', EXTRACT(YEAR FROM now())),
        ('ticket', 'TKT', EXTRACT(YEAR FROM now())),
        ('project', 'PRJ', EXTRACT(YEAR FROM now()))
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "document_sequences"`);
  }
}
