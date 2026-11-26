import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { ClientAssetEntity } from './entities/client-asset.entity';

/** client-assets: staff manage, including delete (resources.md). */
export const CLIENT_ASSET_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['staff'],
  archive: ['staff'],
};

@Injectable()
export class ClientAssetsService extends BaseCrudService<ClientAssetEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: ClientAssetEntity,
      policy: CLIENT_ASSET_POLICY,
      searchColumns: ['name', 'serialNumber'],
      includes: {
        client: {
          foreignKey: 'clientId',
          table: 'clients',
          labelColumn: 'name',
        },
      },
    });
  }
}
