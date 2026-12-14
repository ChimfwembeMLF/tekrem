import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { BaseCrudService, type ResourcePolicy } from '../../common/crud';
import { ProjectDocumentEntity } from './entities/project-document.entity';

/** project documentation pages: staff manage, including delete; not archivable. */
export const PROJECT_DOCUMENT_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['staff'],
  archive: 'none',
};

@Injectable()
export class ProjectDocumentsService extends BaseCrudService<ProjectDocumentEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: ProjectDocumentEntity,
      policy: PROJECT_DOCUMENT_POLICY,
      searchColumns: ['title', 'content'],
    });
  }
}
