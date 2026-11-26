import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { createCrudController } from '../../common/crud';
import {
  CreateProductionJobDto,
  UpdateProductionJobDto,
} from './dtos/production-job.dto';
import { CreatePrintRunDto, UpdatePrintRunDto } from './dtos/print-run.dto';
import {
  CreateDesignBriefDto,
  UpdateDesignBriefDto,
} from './dtos/design-brief.dto';
import { CreateMachineDto, UpdateMachineDto } from './dtos/machine.dto';
import {
  CreateWorkstationDto,
  UpdateWorkstationDto,
} from './dtos/workstation.dto';
import {
  CreateMaintenanceScheduleDto,
  UpdateMaintenanceScheduleDto,
} from './dtos/maintenance-schedule.dto';
import { ProductionJobEntity } from './entities/production-job.entity';
import { PrintRunEntity } from './entities/print-run.entity';
import { DesignBriefEntity } from './entities/design-brief.entity';
import { MachineEntity } from './entities/machine.entity';
import { WorkstationEntity } from './entities/workstation.entity';
import { MaintenanceScheduleEntity } from './entities/maintenance-schedule.entity';
import {
  PRODUCTION_JOB_POLICY,
  ProductionJobsService,
} from './production-jobs.service';
import { PRINT_RUN_POLICY, PrintRunsService } from './print-runs.service';
import {
  DESIGN_BRIEF_POLICY,
  DesignBriefsService,
} from './design-briefs.service';
import { MACHINE_POLICY, MachinesService } from './machines.service';
import {
  WORKSTATION_POLICY,
  WorkstationsService,
} from './workstations.service';
import {
  MAINTENANCE_SCHEDULE_POLICY,
  MaintenanceSchedulesService,
} from './maintenance-schedules.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ProductionJobEntity,
      PrintRunEntity,
      DesignBriefEntity,
      MachineEntity,
      WorkstationEntity,
      MaintenanceScheduleEntity,
    ]),
  ],
  controllers: [
    createCrudController({
      path: 'production-jobs',
      policy: PRODUCTION_JOB_POLICY,
      service: ProductionJobsService,
      createDto: CreateProductionJobDto,
      updateDto: UpdateProductionJobDto,
    }),
    createCrudController({
      path: 'print-runs',
      policy: PRINT_RUN_POLICY,
      service: PrintRunsService,
      createDto: CreatePrintRunDto,
      updateDto: UpdatePrintRunDto,
    }),
    createCrudController({
      path: 'design-briefs',
      policy: DESIGN_BRIEF_POLICY,
      service: DesignBriefsService,
      createDto: CreateDesignBriefDto,
      updateDto: UpdateDesignBriefDto,
    }),
    createCrudController({
      path: 'machines',
      policy: MACHINE_POLICY,
      service: MachinesService,
      createDto: CreateMachineDto,
      updateDto: UpdateMachineDto,
    }),
    createCrudController({
      path: 'workstations',
      policy: WORKSTATION_POLICY,
      service: WorkstationsService,
      createDto: CreateWorkstationDto,
      updateDto: UpdateWorkstationDto,
    }),
    createCrudController({
      path: 'maintenance-schedules',
      policy: MAINTENANCE_SCHEDULE_POLICY,
      service: MaintenanceSchedulesService,
      createDto: CreateMaintenanceScheduleDto,
      updateDto: UpdateMaintenanceScheduleDto,
    }),
  ],
  providers: [
    ProductionJobsService,
    PrintRunsService,
    DesignBriefsService,
    MachinesService,
    WorkstationsService,
    MaintenanceSchedulesService,
  ],
  exports: [
    ProductionJobsService,
    PrintRunsService,
    DesignBriefsService,
    MachinesService,
    WorkstationsService,
    MaintenanceSchedulesService,
  ],
})
export class ProductionModule {}
