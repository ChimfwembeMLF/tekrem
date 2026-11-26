import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Accounts, roles and sessions (data-model.md §1, research R2–R3).
 * Replaces Supabase `auth.users` + `public.profiles` + `public.user_roles`.
 * Fails if a legacy integer-keyed `users` table exists, rather than dropping data.
 */
export class IdentitySchema1763600000000 implements MigrationInterface {
  name = 'IdentitySchema1763600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS citext`);
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pgcrypto`);

    await queryRunner.query(`
      CREATE TYPE public.app_role AS ENUM (
        'super_admin', 'managing_director', 'creative_director', 'production_manager',
        'graphic_designer', 'brand_specialist', 'sales_executive', 'marketing_officer',
        'receptionist', 'finance_officer', 'inventory_officer', 'machine_operator',
        'print_operator', 'driver', 'customer'
      )`);
    await queryRunner.query(`
      CREATE TYPE public.user_status AS ENUM (
        'unclaimed', 'pending_verification', 'active', 'disabled'
      )`);

    await queryRunner.query(`
      CREATE TABLE public.users (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        email citext NOT NULL,
        full_name text NOT NULL,
        avatar_url text,
        job_title text,
        phone text,
        password_hash text,
        google_sub text,
        status public.user_status NOT NULL DEFAULT 'pending_verification',
        email_verified_at timestamptz,
        last_sign_in_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT users_email_key UNIQUE (email),
        CONSTRAINT users_google_sub_key UNIQUE (google_sub)
      )`);

    await queryRunner.query(`
      CREATE TABLE public.user_roles (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
        role public.app_role NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT user_roles_user_id_role_key UNIQUE (user_id, role)
      )`);

    await queryRunner.query(`
      CREATE TABLE public.sessions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
        refresh_token_hash char(64) NOT NULL,
        previous_token_hash char(64),
        expires_at timestamptz NOT NULL,
        revoked_at timestamptz,
        user_agent text,
        ip text,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT sessions_refresh_token_hash_key UNIQUE (refresh_token_hash)
      )`);
    await queryRunner.query(
      `CREATE INDEX idx_sessions_user ON public.sessions(user_id)`,
    );
    await queryRunner.query(
      `CREATE INDEX idx_sessions_previous_token ON public.sessions(previous_token_hash)`,
    );

    await queryRunner.query(`
      CREATE TABLE public.email_verifications (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
        token_hash char(64) NOT NULL,
        pending_password_hash text,
        expires_at timestamptz NOT NULL,
        used_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT email_verifications_token_hash_key UNIQUE (token_hash)
      )`);
    await queryRunner.query(
      `CREATE INDEX idx_email_verifications_user ON public.email_verifications(user_id)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE public.email_verifications`);
    await queryRunner.query(`DROP TABLE public.sessions`);
    await queryRunner.query(`DROP TABLE public.user_roles`);
    await queryRunner.query(`DROP TABLE public.users`);
    await queryRunner.query(`DROP TYPE public.user_status`);
    await queryRunner.query(`DROP TYPE public.app_role`);
  }
}
