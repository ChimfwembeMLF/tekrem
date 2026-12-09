import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * SMS one-time passcodes (phone verification and login 2FA). Only the bcrypt hash of the code is
 * stored; rows are single-use (`used_at`) and expire by `expires_at`.
 */
export class CreateSmsOtpCodes1764300000000 implements MigrationInterface {
  name = 'CreateSmsOtpCodes1764300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "sms_otp_codes" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "phone" text NOT NULL,
        "purpose" text NOT NULL,
        "code_hash" text NOT NULL,
        "expires_at" timestamptz NOT NULL,
        "used_at" timestamptz,
        "attempts" integer NOT NULL DEFAULT 0,
        CONSTRAINT "pk_sms_otp_codes" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_sms_otp_phone_purpose"
        ON "sms_otp_codes" ("phone", "purpose")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_sms_otp_phone_purpose"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "sms_otp_codes"`);
  }
}
