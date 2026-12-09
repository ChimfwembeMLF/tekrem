import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import {
  BaseCrudService,
  type ResourcePolicy,
  type WriteContext,
} from '../../common/crud';
import { NotificationsService } from '../notifications/notifications.service';
import { TaskEntity } from './entities/task.entity';

/** tasks: staff manage; delete is admin-only (resources.md). */
export const TASK_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: ['staff'],
};

@Injectable()
export class TasksService extends BaseCrudService<TaskEntity> {
  constructor(
    dataSource: DataSource,
    private readonly notifications: NotificationsService,
  ) {
    super(dataSource, {
      entity: TaskEntity,
      policy: TASK_POLICY,
      searchColumns: ['title'],
      includes: {
        project: {
          foreignKey: 'projectId',
          table: 'projects',
          labelColumn: 'name',
        },
        assignee: {
          foreignKey: 'assigneeId',
          table: 'users',
          labelColumn: 'full_name',
        },
      },
    });
  }

  // trg_task_assigned: notify the assignee when a card is assigned or reassigned.
  private async notifyAssignee(
    task: TaskEntity,
    write: WriteContext,
  ): Promise<void> {
    if (!task.assigneeId) {
      return;
    }
    await this.notifications.notifyUsers(write, [task.assigneeId], {
      title: 'Card assigned to you',
      body: task.title,
      link: task.projectId ? `/app/projects/${task.projectId}` : '/app/tasks',
      category: 'project',
      email: true,
    });
  }

  protected async afterCreate(
    created: TaskEntity,
    write: WriteContext,
  ): Promise<void> {
    await this.notifyAssignee(created, write);
  }

  protected async afterUpdate(
    before: TaskEntity,
    after: TaskEntity,
    write: WriteContext,
  ): Promise<void> {
    if (after.assigneeId && before.assigneeId !== after.assigneeId) {
      await this.notifyAssignee(after, write);
    }
  }
}
