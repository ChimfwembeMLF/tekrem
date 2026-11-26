import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { createCrudController } from '../../common/crud';
import { CreateSalaryBandDto, UpdateSalaryBandDto } from './dtos/payroll.dto';
import { PayrollSettingsEntity } from './entities/payroll-settings.entity';
import { SalaryBandEntity } from './entities/salary-band.entity';
import { PayrollRunEntity } from './entities/payroll-run.entity';
import { PayrollItemEntity } from './entities/payroll-item.entity';
import { SALARY_BAND_POLICY, SalaryBandsService } from './salary-bands.service';
import { PayrollSettingsService } from './payroll-settings.service';
import { PayrollRunsService } from './payroll-runs.service';
import { PayrollController, PayrollReadController } from './payroll.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PayrollSettingsEntity,
      SalaryBandEntity,
      PayrollRunEntity,
      PayrollItemEntity,
    ]),
  ],
  controllers: [
    PayrollController,
    PayrollReadController,
    createCrudController({
      path: 'salary-bands',
      policy: SALARY_BAND_POLICY,
      service: SalaryBandsService,
      createDto: CreateSalaryBandDto,
      updateDto: UpdateSalaryBandDto,
    }),
  ],
  providers: [SalaryBandsService, PayrollSettingsService, PayrollRunsService],
  exports: [PayrollSettingsService, PayrollRunsService],
})
export class PayrollModule {}
