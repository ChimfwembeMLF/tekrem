import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { MaintenanceScheduleEntity } from './entities/maintenance-schedule.entity';

/** maintenance-schedules: staff manage, including delete (resources.md). */
export const MAINTENANCE_SCHEDULE_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['staff'],
  archive: ['staff'],
};

@Injectable()
export class MaintenanceSchedulesService extends BaseCrudService<MaintenanceScheduleEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: MaintenanceScheduleEntity,
      policy: MAINTENANCE_SCHEDULE_POLICY,
      searchColumns: ['title'],
    });
  }
}
