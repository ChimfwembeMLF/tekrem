import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Per-user in-app notification preferences (category → enabled). */
export class UserNotificationPrefs1763900000000 implements MigrationInterface {
  name = 'UserNotificationPrefs1763900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "notification_prefs" jsonb NOT NULL DEFAULT '{}'::jsonb`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "notification_prefs"`,
    );
  }
}
