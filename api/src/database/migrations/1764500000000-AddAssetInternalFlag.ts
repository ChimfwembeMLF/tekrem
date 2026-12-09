import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Let the asset register hold Tekrem-owned (internal) assets alongside client assets. An internal
 * asset has `internal = true` and no `client_id`.
 */
export class AddAssetInternalFlag1764500000000 implements MigrationInterface {
  name = 'AddAssetInternalFlag1764500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "client_assets"
        ADD COLUMN IF NOT EXISTS "internal" boolean NOT NULL DEFAULT false
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "client_assets" DROP COLUMN IF EXISTS "internal"
    `);
  }
}
