import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import {
  BaseCrudService,
  type ResourcePolicy,
  type WriteContext,
} from '../../common/crud';
import { AppRole } from '../../constants';
import { NotificationsService } from '../notifications/notifications.service';
import { ReleaseEntity } from './entities/release.entity';

/** releases: staff manage, including delete; not archivable (resources.md). */
export const RELEASE_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['staff'],
  archive: 'none',
};

const RELEASE_ROLES = [
  AppRole.SUPER_ADMIN,
  AppRole.MANAGING_DIRECTOR,
  AppRole.SALES_EXECUTIVE,
];

@Injectable()
export class ReleasesService extends BaseCrudService<ReleaseEntity> {
  constructor(
    dataSource: DataSource,
    private readonly notifications: NotificationsService,
  ) {
    super(dataSource, {
      entity: ReleaseEntity,
      policy: RELEASE_POLICY,
      searchColumns: ['version'],
    });
  }

  // trg_release_status: stamp the release date and notify when it ships.
  protected async beforeUpdate(
    before: ReleaseEntity,
    changes: Partial<ReleaseEntity>,
  ): Promise<void> {
    const nextStatus = changes.status ?? before.status;
    if (
      nextStatus === 'released' &&
      before.status !== 'released' &&
      !(changes.releaseDate ?? before.releaseDate)
    ) {
      changes.releaseDate = new Date().toISOString().slice(0, 10);
    }
  }

  protected async afterUpdate(
    before: ReleaseEntity,
    after: ReleaseEntity,
    write: WriteContext,
  ): Promise<void> {
    if (after.status === 'released' && before.status !== 'released') {
      await this.notifications.notifyRoles(write, RELEASE_ROLES, {
        title: `Released ${after.version}`,
        body: after.name,
        link: `/app/projects/${after.projectId}`,
        category: 'project',
      });
    }
  }
}
