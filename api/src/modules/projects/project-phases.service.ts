import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { ProjectPhaseEntity } from './entities/project-phase.entity';

/** project-phases: staff manage, including delete; not archivable (resources.md). */
export const PROJECT_PHASE_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['staff'],
  archive: 'none',
};

@Injectable()
export class ProjectPhasesService extends BaseCrudService<ProjectPhaseEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: ProjectPhaseEntity,
      policy: PROJECT_PHASE_POLICY,
      searchColumns: ['name'],
    });
  }
}
