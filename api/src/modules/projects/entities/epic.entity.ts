import { Column, Entity } from 'typeorm';

import { AbstractEntity } from '../../../common/abstract.entity';
import { TaskStatus } from '../../../constants';

/** An epic grouping tasks (table `epics`). */
@Entity({ name: 'epics' })
export class EpicEntity extends AbstractEntity {
  @Column({ type: 'uuid' })
  projectId: string;

  @Column({ type: 'text' })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'text', default: '#515AA6' })
  color: string;

  @Column({ type: 'enum', enum: TaskStatus, default: TaskStatus.TODO })
  status: TaskStatus;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string | null;
}
