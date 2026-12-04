import { Column, Entity } from 'typeorm';

import { BaseIdEntity } from '../../../common/abstract.entity';

/** A public holiday; excluded from leave-day counting. */
@Entity({ name: 'holidays' })
export class HolidayEntity extends BaseIdEntity {
  @Column({ type: 'date', unique: true })
  date: string;

  @Column({ type: 'text' })
  name: string;
}
