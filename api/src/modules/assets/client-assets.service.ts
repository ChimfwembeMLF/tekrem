import { BadRequestException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import type { WriteContext } from '../../common/crud';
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

  protected async beforeCreate(
    values: Partial<ClientAssetEntity>,
    _write: WriteContext,
  ): Promise<void> {
    this.reconcileOwner(
      values,
      values.internal ?? false,
      values.clientId ?? null,
    );
  }

  protected async beforeUpdate(
    before: ClientAssetEntity,
    changes: Partial<ClientAssetEntity>,
    _write: WriteContext,
  ): Promise<void> {
    // Fall back to the existing row for any field the patch doesn't touch.
    const internal =
      changes.internal !== undefined ? changes.internal : before.internal;
    const clientId =
      changes.clientId !== undefined ? changes.clientId : before.clientId;
    this.reconcileOwner(changes, internal, clientId);
  }

  /**
   * An asset is either Tekrem-owned (`internal`, no client) or client-owned (a client is
   * required). Internal assets have their client cleared rather than rejected.
   */
  private reconcileOwner(
    target: Partial<ClientAssetEntity>,
    internal: boolean,
    clientId: string | null,
  ): void {
    if (internal) {
      target.clientId = null;
      return;
    }
    if (!clientId) {
      throw new BadRequestException(
        "A client is required for a client-owned asset. Turn on 'internal' for Tekrem-owned assets.",
      );
    }
  }
}
