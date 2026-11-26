import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { ClientEntity } from './entities/client.entity';

/** clients: staff see all; a portal customer sees only their own client row (resources.md). */
export const CLIENT_POLICY: ResourcePolicy = {
  read: ['staff', 'portal'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: ['staff'],
  portalColumn: 'id',
};

@Injectable()
export class ClientsService extends BaseCrudService<ClientEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: ClientEntity,
      policy: CLIENT_POLICY,
      searchColumns: ['name', 'company', 'email'],
    });
  }
}
