import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { DocumentsController } from './documents.controller';
import { DocumentSequencesService } from './document-sequences.service';
import { DocumentSequenceEntity } from './entities/document-sequence.entity';

@Module({
  imports: [TypeOrmModule.forFeature([DocumentSequenceEntity])],
  controllers: [DocumentsController],
  providers: [DocumentSequencesService],
  exports: [DocumentSequencesService],
})
export class DocumentsModule {}
