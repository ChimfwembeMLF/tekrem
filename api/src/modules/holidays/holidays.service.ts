import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { HolidayEntity } from './entities/holiday.entity';

@Injectable()
export class HolidaysService {
  constructor(private readonly dataSource: DataSource) {}

  private get repo() {
    return this.dataSource.getRepository(HolidayEntity);
  }

  list(): Promise<HolidayEntity[]> {
    return this.repo.find({ order: { date: 'ASC' } });
  }

  create(date: string, name: string): Promise<HolidayEntity> {
    return this.repo.save(this.repo.create({ date, name }));
  }

  async remove(id: string): Promise<void> {
    await this.repo.delete({ id });
  }
}
