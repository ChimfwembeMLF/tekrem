import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { SalaryBandEntity } from './entities/salary-band.entity';

/** salary-bands: staff read, admin write (resources.md). */
export const SALARY_BAND_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['admin'],
  update: ['admin'],
  remove: ['admin'],
  archive: ['staff'],
};

@Injectable()
export class SalaryBandsService extends BaseCrudService<SalaryBandEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: SalaryBandEntity,
      policy: SALARY_BAND_POLICY,
      searchColumns: ['grade', 'name'],
    });
  }
}
