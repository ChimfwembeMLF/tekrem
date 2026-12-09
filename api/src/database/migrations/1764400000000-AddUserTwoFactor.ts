import type { MigrationInterface, QueryRunner } from 'typeorm';

/** SMS-based two-factor authentication opt-in for password sign-in. */
export class AddUserTwoFactor1764400000000 implements MigrationInterface {
  name = 'AddUserTwoFactor1764400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users"
        ADD COLUMN IF NOT EXISTS "two_factor_enabled" boolean NOT NULL DEFAULT false
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users" DROP COLUMN IF EXISTS "two_factor_enabled"
    `);
  }
}
