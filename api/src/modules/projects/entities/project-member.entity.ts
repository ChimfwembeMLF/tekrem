import { Column, Entity } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';

/**
 * A person assigned to a project, with a role (table `project_members`). One row per user per
 * project (enforced by a unique key). Powers assignee pickers, "my projects" and capacity views.
 */
@Entity({ name: 'project_members' })
export class ProjectMemberEntity extends AbstractEntity {
  @Column({ type: 'uuid' })
  projectId: string;

  @Column({ type: 'uuid' })
  userId: string;

  /** lead | developer | designer | reviewer | qa | member — semantics, not a hard enum. */
  @Column({ type: 'text', default: 'member' })
  role: string;

  /** Optional allocation to this project, 0–100%. */
  @Column({ type: 'integer', nullable: true })
  allocationPct: number | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string | null;
}
