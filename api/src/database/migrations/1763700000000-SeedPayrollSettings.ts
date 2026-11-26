import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Seeds the single `payroll_settings` row. The business schema is data-free (research R12), but
 * payroll calculation and the ledger lock read this singleton, so it must exist. The row relies
 * on the column defaults (overtime/NAPSA/NHIMA rates, standard week hours and the default PAYE
 * bands) defined by the business schema; HR admins edit them in Payroll setup afterwards.
 */
export class SeedPayrollSettings1763700000000 implements MigrationInterface {
  name = 'SeedPayrollSettings1763700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO payroll_settings (id) VALUES (true) ON CONFLICT (id) DO NOTHING`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM payroll_settings WHERE id = true`);
  }
}
