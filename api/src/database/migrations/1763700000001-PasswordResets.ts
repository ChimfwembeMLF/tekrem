import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Single-use password-reset links. Only the token's SHA-256 hash is stored (never the token). */
export class PasswordResets1763700000001 implements MigrationInterface {
  name = 'PasswordResets1763700000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE password_resets (
      id uuid DEFAULT gen_random_uuid() NOT NULL,
      user_id uuid NOT NULL,
      token_hash char(64) NOT NULL,
      expires_at timestamptz NOT NULL,
      used_at timestamptz,
      created_at timestamptz DEFAULT now() NOT NULL,
      updated_at timestamptz DEFAULT now() NOT NULL,
      CONSTRAINT password_resets_pkey PRIMARY KEY (id),
      CONSTRAINT password_resets_token_hash_key UNIQUE (token_hash),
      CONSTRAINT password_resets_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`);
    await queryRunner.query(
      `CREATE INDEX idx_password_resets_user ON password_resets USING btree (user_id)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS password_resets`);
  }
}
