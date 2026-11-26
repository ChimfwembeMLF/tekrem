import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { EpicEntity } from './entities/epic.entity';

/** epics: staff manage, including delete; not archivable (resources.md). */
export const EPIC_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['staff'],
  archive: 'none',
};

@Injectable()
export class EpicsService extends BaseCrudService<EpicEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: EpicEntity,
      policy: EPIC_POLICY,
      searchColumns: ['title'],
    });
  }
}
