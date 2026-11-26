import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import {
  BaseCrudService,
  type ResourcePolicy,
  type WriteContext,
} from '../../common/crud';
import { AppRole } from '../../constants';
import { NotificationsService } from '../notifications/notifications.service';
import { ProjectMilestoneEntity } from './entities/project-milestone.entity';

/** project-milestones: staff manage, including delete; not archivable (resources.md). */
export const PROJECT_MILESTONE_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['staff'],
  archive: 'none',
};

const MILESTONE_ROLES = [
  AppRole.SUPER_ADMIN,
  AppRole.MANAGING_DIRECTOR,
  AppRole.FINANCE_OFFICER,
];

@Injectable()
export class MilestonesService extends BaseCrudService<ProjectMilestoneEntity> {
  constructor(
    dataSource: DataSource,
    private readonly notifications: NotificationsService,
  ) {
    super(dataSource, {
      entity: ProjectMilestoneEntity,
      policy: PROJECT_MILESTONE_POLICY,
      searchColumns: ['title'],
    });
  }

  // trg_milestone_done: stamp/clear completedAt on the completion flag.
  protected async beforeUpdate(
    before: ProjectMilestoneEntity,
    changes: Partial<ProjectMilestoneEntity>,
  ): Promise<void> {
    if (changes.completed === undefined) {
      return;
    }
    if (changes.completed && !before.completed) {
      changes.completedAt = new Date();
    } else if (!changes.completed) {
      changes.completedAt = null;
    }
  }

  protected async afterUpdate(
    before: ProjectMilestoneEntity,
    after: ProjectMilestoneEntity,
    write: WriteContext,
  ): Promise<void> {
    if (after.completed && !before.completed) {
      await this.notifications.notifyRoles(write, MILESTONE_ROLES, {
        title: `Milestone reached: ${after.title}`,
        body:
          after.billingAmount != null
            ? `Ready to invoice ${after.billingAmount}`
            : null,
        link: `/app/projects/${after.projectId}`,
        category: 'project',
      });
    }
  }
}
