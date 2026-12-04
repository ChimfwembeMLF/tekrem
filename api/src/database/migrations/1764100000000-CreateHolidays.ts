import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Public-holiday calendar, excluded from leave-day counting. Seeds Zambia's 2026 holidays. */
export class CreateHolidays1764100000000 implements MigrationInterface {
  name = 'CreateHolidays1764100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "holidays" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "date" date NOT NULL UNIQUE,
        "name" text NOT NULL
      )
    `);
    await queryRunner.query(`
      INSERT INTO "holidays" ("date", "name") VALUES
        ('2026-01-01', 'New Year''s Day'),
        ('2026-03-08', 'International Women''s Day'),
        ('2026-03-12', 'Youth Day'),
        ('2026-05-01', 'Labour Day'),
        ('2026-05-25', 'Africa Freedom Day'),
        ('2026-07-06', 'Heroes'' Day'),
        ('2026-07-07', 'Unity Day'),
        ('2026-08-03', 'Farmers'' Day'),
        ('2026-10-18', 'National Day of Prayer'),
        ('2026-10-24', 'Independence Day'),
        ('2026-12-25', 'Christmas Day')
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "holidays"`);
  }
}
