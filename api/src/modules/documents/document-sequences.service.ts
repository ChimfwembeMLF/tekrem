import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { DocumentSequenceEntity } from './entities/document-sequence.entity';

@Injectable()
export class DocumentSequencesService {
  constructor(private readonly dataSource: DataSource) {}

  list(): Promise<DocumentSequenceEntity[]> {
    return this.dataSource
      .getRepository(DocumentSequenceEntity)
      .find({ order: { type: 'ASC' } });
  }

  async update(
    type: string,
    changes: Partial<DocumentSequenceEntity>,
    updatedBy: string,
  ): Promise<DocumentSequenceEntity> {
    const repo = this.dataSource.getRepository(DocumentSequenceEntity);
    await repo.update({ type }, { ...changes, updatedBy });
    return repo.findOneByOrFail({ type });
  }
}
