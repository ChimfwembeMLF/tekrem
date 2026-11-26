import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { WorkstationEntity } from './entities/workstation.entity';

/** workstations: staff manage; delete is admin-only (resources.md). */
export const WORKSTATION_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: ['staff'],
};

@Injectable()
export class WorkstationsService extends BaseCrudService<WorkstationEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: WorkstationEntity,
      policy: WORKSTATION_POLICY,
      searchColumns: ['name'],
    });
  }
}
