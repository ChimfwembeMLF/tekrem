import { Column, Entity } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';

/**
 * A page in a project's documentation tree (table `project_documents`).
 * `parentId` nests pages into a tree; `content` is Markdown.
 */
@Entity({ name: 'project_documents' })
export class ProjectDocumentEntity extends AbstractEntity {
  @Column({ type: 'uuid' })
  projectId: string;

  @Column({ type: 'uuid', nullable: true })
  parentId: string | null;

  @Column({ type: 'text', default: 'Untitled' })
  title: string;

  @Column({ type: 'text', nullable: true })
  content: string | null;

  @Column({ type: 'integer', default: 0 })
  position: number;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string | null;
}
