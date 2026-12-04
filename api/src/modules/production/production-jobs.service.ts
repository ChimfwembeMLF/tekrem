import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import {
  BaseCrudService,
  type ResourcePolicy,
  type WriteContext,
} from '../../common/crud';
import { AppRole } from '../../constants';
import { NotificationsService } from '../notifications/notifications.service';
import { ProductionJobEntity } from './entities/production-job.entity';

/** production-jobs: staff manage; delete is admin-only (resources.md). */
export const PRODUCTION_JOB_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: ['staff'],
};

const JOB_STATUS_ROLES = [
  AppRole.SUPER_ADMIN,
  AppRole.MANAGING_DIRECTOR,
  AppRole.PRODUCTION_MANAGER,
  AppRole.PRINT_OPERATOR,
  AppRole.MACHINE_OPERATOR,
];

@Injectable()
export class ProductionJobsService extends BaseCrudService<ProductionJobEntity> {
  constructor(
    dataSource: DataSource,
    private readonly notifications: NotificationsService,
  ) {
    super(dataSource, {
      entity: ProductionJobEntity,
      policy: PRODUCTION_JOB_POLICY,
      searchColumns: ['jobNumber', 'title'],
      documentNumber: { type: 'production_job', field: 'jobNumber' },
    });
  }

  // trg_notify_job_status
  protected async afterUpdate(
    before: ProductionJobEntity,
    after: ProductionJobEntity,
    write: WriteContext,
  ): Promise<void> {
    if (before.status === after.status) {
      return;
    }
    await this.notifications.notifyRoles(write, JOB_STATUS_ROLES, {
      title: `Job ${after.jobNumber} → ${after.status.replace(/_/g, ' ')}`,
      body: after.title,
      link: '/app/production',
      category: 'production',
    });
    await this.notifications.notifyUsers(write, [after.operatorId], {
      title: `Job ${after.jobNumber} status changed`,
      body: after.title,
      link: '/app/production',
      category: 'production',
    });
  }
}
