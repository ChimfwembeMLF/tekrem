import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { DesignBriefEntity } from './entities/design-brief.entity';

/** design-briefs: staff manage; delete is admin-only (resources.md). */
export const DESIGN_BRIEF_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: ['staff'],
};

@Injectable()
export class DesignBriefsService extends BaseCrudService<DesignBriefEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: DesignBriefEntity,
      policy: DESIGN_BRIEF_POLICY,
      searchColumns: ['title'],
    });
  }
}
