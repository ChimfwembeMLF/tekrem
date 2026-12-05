import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';

import {
  BaseCrudService,
  type ResourcePolicy,
  type WriteContext,
} from '../../common/crud';
import { AppRole } from '../../constants';
import type { AccessContext } from '../../common/access';
import { NotificationsService } from '../notifications/notifications.service';
import { ProjectEntity } from './entities/project.entity';
import { ProjectPhaseEntity } from './entities/project-phase.entity';
import { ProjectMilestoneEntity } from './entities/project-milestone.entity';

/** projects: staff see all; a portal customer sees their own clients' projects (resources.md). */
export const PROJECT_POLICY: ResourcePolicy = {
  read: ['staff', 'portal'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: ['staff'],
  portalColumn: 'clientId',
};

const PROJECT_STATUS_ROLES = [
  AppRole.SUPER_ADMIN,
  AppRole.MANAGING_DIRECTOR,
  AppRole.CREATIVE_DIRECTOR,
  AppRole.PRODUCTION_MANAGER,
  AppRole.SALES_EXECUTIVE,
];

@Injectable()
export class ProjectsService extends BaseCrudService<ProjectEntity> {
  constructor(
    dataSource: DataSource,
    private readonly notifications: NotificationsService,
  ) {
    super(dataSource, {
      entity: ProjectEntity,
      policy: PROJECT_POLICY,
      searchColumns: ['code', 'name'],
      documentNumber: { type: 'project', field: 'code' },
      includes: {
        client: {
          foreignKey: 'clientId',
          table: 'clients',
          labelColumn: 'name',
        },
      },
    });
  }

  /** Portal detail: a customer's project with its phases and milestones. */
  async portalDetail(
    access: AccessContext,
    id: string,
  ): Promise<{
    project: ProjectEntity;
    phases: ProjectPhaseEntity[];
    milestones: ProjectMilestoneEntity[];
  }> {
    const project = await this.dataSource
      .getRepository(ProjectEntity)
      .findOne({ where: { id } });
    if (
      !project ||
      !project.clientId ||
      !access.portalClientIds.includes(project.clientId)
    ) {
      throw new NotFoundException('Project not found');
    }
    const phases = await this.dataSource
      .getRepository(ProjectPhaseEntity)
      .find({ where: { projectId: id }, order: { position: 'ASC' } });
    const milestones = await this.dataSource
      .getRepository(ProjectMilestoneEntity)
      .find({ where: { projectId: id }, order: { dueDate: 'ASC' } });
    return { project, phases, milestones };
  }

  // trg_notify_project_status
  protected async afterUpdate(
    before: ProjectEntity,
    after: ProjectEntity,
    write: WriteContext,
  ): Promise<void> {
    if (before.status === after.status) {
      return;
    }
    const status = after.status.replace(/_/g, ' ');
    await this.notifications.notifyRoles(write, PROJECT_STATUS_ROLES, {
      title: `Project ${after.code} is now ${status}`,
      body: after.name,
      link: '/app/projects',
      category: 'project',
    });
    await this.notifications.notifyUsers(write, [after.managerId], {
      title: `Project ${after.code} status changed`,
      body: after.name,
      link: '/app/projects',
      category: 'project',
    });
  }
}
