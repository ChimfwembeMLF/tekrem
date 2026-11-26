import { Injectable } from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';

import type { PayrollCalcSettings } from './calc/payslip';
import { PayrollSettingsEntity } from './entities/payroll-settings.entity';

/**
 * Reads and updates the single `payroll_settings` row. The singleton is seeded by the
 * `SeedPayrollSettings` migration (not on boot), so the app starts cleanly whether or not
 * migrations have run yet.
 */
@Injectable()
export class PayrollSettingsService {
  constructor(private readonly dataSource: DataSource) {}

  get(manager?: EntityManager): Promise<PayrollSettingsEntity> {
    const repo = (manager ?? this.dataSource).getRepository(
      PayrollSettingsEntity,
    );
    return repo.findOneByOrFail({ id: true });
  }

  async update(
    changes: Partial<PayrollSettingsEntity>,
    updatedBy: string,
  ): Promise<PayrollSettingsEntity> {
    const repo = this.dataSource.getRepository(PayrollSettingsEntity);
    await repo.update({ id: true }, { ...changes, updatedBy });
    return repo.findOneByOrFail({ id: true });
  }

  /** The numeric view of settings used by the payslip calculator. */
  static toCalc(settings: PayrollSettingsEntity): PayrollCalcSettings {
    return {
      overtimeAfterHours: Number(settings.overtimeAfterHours),
      overtimeRate: Number(settings.overtimeRate),
      restDayRate: Number(settings.restDayRate),
      napsaRate: Number(settings.napsaRate),
      napsaCeiling: Number(settings.napsaCeiling),
      nhimaRate: Number(settings.nhimaRate),
      standardWeekHours: Number(settings.standardWeekHours),
      payeBands: settings.payeBands,
    };
  }
}
