import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { LeadEntity } from './entities/lead.entity';

export const LEAD_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: ['staff'],
};

@Injectable()
export class LeadsService extends BaseCrudService<LeadEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: LeadEntity,
      policy: LEAD_POLICY,
      searchColumns: ['title', 'contactName', 'company'],
    });
  }
}
