import { ConflictException, Injectable } from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';

import {
  BaseCrudService,
  type ResourcePolicy,
  type WriteContext,
} from '../../common/crud';
import { AppRole } from '../../constants';
import { NotificationsService } from '../notifications/notifications.service';
import { SprintEntity } from './entities/sprint.entity';

/** sprints: staff manage, including delete; not archivable (resources.md). */
export const SPRINT_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['staff'],
  archive: 'none',
};

const SPRINT_ROLES = [AppRole.SUPER_ADMIN, AppRole.MANAGING_DIRECTOR];

@Injectable()
export class SprintsService extends BaseCrudService<SprintEntity> {
  constructor(
    dataSource: DataSource,
    private readonly notifications: NotificationsService,
  ) {
    super(dataSource, {
      entity: SprintEntity,
      policy: SPRINT_POLICY,
      searchColumns: ['name'],
    });
  }

  /** trg_sprint_status guard: at most one active sprint per project. */
  private async assertNoOtherActive(
    manager: EntityManager,
    projectId: string,
    excludeId: string | null,
  ): Promise<void> {
    const rows = await manager.query<{ id: string }[]>(
      `SELECT id FROM sprints
        WHERE project_id = $1 AND status = 'active' AND ($2::uuid IS NULL OR id <> $2)
        LIMIT 1`,
      [projectId, excludeId],
    );
    if (rows.length > 0) {
      throw new ConflictException(
        'Another sprint is already active on this project. Complete it first.',
      );
    }
  }

  private notifyStarted(sprint: SprintEntity, write: WriteContext) {
    return this.notifications.notifyRoles(write, SPRINT_ROLES, {
      title: `Sprint started: ${sprint.name}`,
      body: sprint.goal,
      link: `/app/projects/${sprint.projectId}`,
      category: 'project',
    });
  }

  protected async beforeCreate(
    values: Partial<SprintEntity>,
    write: WriteContext,
  ): Promise<void> {
    if (values.status === 'active' && values.projectId) {
      await this.assertNoOtherActive(write.manager, values.projectId, null);
    }
  }

  protected async afterCreate(
    created: SprintEntity,
    write: WriteContext,
  ): Promise<void> {
    if (created.status === 'active') {
      await this.notifyStarted(created, write);
    }
  }

  protected async beforeUpdate(
    before: SprintEntity,
    changes: Partial<SprintEntity>,
    write: WriteContext,
  ): Promise<void> {
    const nextStatus = changes.status ?? before.status;
    if (nextStatus === 'active' && before.status !== 'active') {
      await this.assertNoOtherActive(
        write.manager,
        before.projectId,
        before.id,
      );
    }
  }

  protected async afterUpdate(
    before: SprintEntity,
    after: SprintEntity,
    write: WriteContext,
  ): Promise<void> {
    if (after.status === 'active' && before.status !== 'active') {
      await this.notifyStarted(after, write);
    } else if (after.status === 'completed' && before.status !== 'completed') {
      await write.manager.query(
        `UPDATE tasks SET sprint_id = NULL WHERE sprint_id = $1 AND status <> 'done'`,
        [after.id],
      );
      await this.notifications.notifyRoles(write, SPRINT_ROLES, {
        title: `Sprint completed: ${after.name}`,
        body: 'Unfinished cards returned to the backlog.',
        link: `/app/projects/${after.projectId}`,
        category: 'project',
      });
    }
  }
}
