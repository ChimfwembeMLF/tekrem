import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { TaskCommentEntity } from './entities/task-comment.entity';

/**
 * task-comments: staff read and create (the server sets `createdBy = me`); no update; the
 * author or an admin may delete; not archivable (resources.md).
 */
export const TASK_COMMENT_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: 'none',
  remove: ['owner', 'admin'],
  archive: 'none',
  ownerColumn: 'createdBy',
};

@Injectable()
export class TaskCommentsService extends BaseCrudService<TaskCommentEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: TaskCommentEntity,
      policy: TASK_COMMENT_POLICY,
      searchColumns: ['body'],
    });
  }
}
