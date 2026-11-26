import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { MachineEntity } from './entities/machine.entity';

/** machines: staff manage; delete is admin-only (resources.md). */
export const MACHINE_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: ['staff'],
};

@Injectable()
export class MachinesService extends BaseCrudService<MachineEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: MachineEntity,
      policy: MACHINE_POLICY,
      searchColumns: ['name'],
    });
  }
}
