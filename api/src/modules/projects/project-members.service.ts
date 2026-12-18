import { BadRequestException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import {
  BaseCrudService,
  type ResourcePolicy,
  type WriteContext,
} from '../../common/crud';
import { ProjectMemberEntity } from './entities/project-member.entity';

/** project_members: staff manage who is on a project (resources.md). */
export const PROJECT_MEMBER_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['staff'],
  archive: 'none',
};

@Injectable()
export class ProjectMembersService extends BaseCrudService<ProjectMemberEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: ProjectMemberEntity,
      policy: PROJECT_MEMBER_POLICY,
      searchColumns: ['role'],
      defaultSort: { column: 'createdAt', order: 'ASC' },
    });
  }

  /** One membership per user per project; stamp who added them. */
  protected async beforeCreate(
    values: Partial<ProjectMemberEntity>,
    write: WriteContext,
  ): Promise<void> {
    const exists = await write.manager
      .getRepository(ProjectMemberEntity)
      .findOneBy({ projectId: values.projectId!, userId: values.userId! });
    if (exists) {
      throw new BadRequestException(
        'That user is already a member of this project',
      );
    }
    values.createdBy ??= write.access.userId;
  }
}
