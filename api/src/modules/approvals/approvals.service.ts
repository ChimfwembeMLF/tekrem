import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import {
  BaseCrudService,
  type ResourcePolicy,
  type WriteContext,
} from '../../common/crud';
import { AppRole } from '../../constants';
import { NotificationsService } from '../notifications/notifications.service';
import { ApprovalEntity } from './entities/approval.entity';

/** approvals: staff manage; delete is admin-only (resources.md). */
export const APPROVAL_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: ['staff'],
};

const REQUEST_ROLES = [
  AppRole.SUPER_ADMIN,
  AppRole.MANAGING_DIRECTOR,
  AppRole.CREATIVE_DIRECTOR,
];
const DECISION_ROLES = [
  AppRole.SUPER_ADMIN,
  AppRole.MANAGING_DIRECTOR,
  AppRole.CREATIVE_DIRECTOR,
  AppRole.GRAPHIC_DESIGNER,
  AppRole.BRAND_SPECIALIST,
];

@Injectable()
export class ApprovalsService extends BaseCrudService<ApprovalEntity> {
  constructor(
    dataSource: DataSource,
    private readonly notifications: NotificationsService,
  ) {
    super(dataSource, {
      entity: ApprovalEntity,
      policy: APPROVAL_POLICY,
      searchColumns: ['title'],
    });
  }

  // trg_notify_approval (insert)
  protected async afterCreate(
    created: ApprovalEntity,
    write: WriteContext,
  ): Promise<void> {
    await this.notifications.notifyRoles(write, REQUEST_ROLES, {
      title: `Approval requested: ${created.title}`,
      body: `Version ${created.version} is awaiting review.`,
      link: '/app/design',
      category: 'approval',
      email: true,
    });
  }

  // trg_notify_approval (status change)
  protected async afterUpdate(
    before: ApprovalEntity,
    after: ApprovalEntity,
    write: WriteContext,
  ): Promise<void> {
    if (before.status === after.status) {
      return;
    }
    const status = after.status.replace(/_/g, ' ');
    await this.notifications.notifyRoles(write, DECISION_ROLES, {
      title: `Approval ${status}: ${after.title}`,
      body: after.feedback ?? `Status updated to ${status}.`,
      link: '/app/design',
      category: 'approval',
    });
    await this.notifications.notifyUsers(write, [after.requestedBy], {
      title: `Your approval request was ${status}`,
      body: after.title,
      link: '/app/design',
      category: 'approval',
      email: true,
    });
  }
}
