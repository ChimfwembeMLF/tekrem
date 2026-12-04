import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import type { AccessContext } from '../../common/access';
import { Access, CurrentUser } from '../../decorators';
import { UpdateSequenceDto } from './dtos/document-sequence.dto';
import { DocumentSequencesService } from './document-sequences.service';

/** Document numbering configuration (admin-only). Numbers are assigned on record create. */
@ApiTags('document-sequences')
@ApiBearerAuth()
@Controller('document-sequences')
export class DocumentsController {
  constructor(private readonly sequences: DocumentSequencesService) {}

  @Get()
  @Access('admin')
  list() {
    return this.sequences.list();
  }

  @Patch(':type')
  @Access('admin')
  update(
    @CurrentUser() user: AccessContext,
    @Param('type') type: string,
    @Body() dto: UpdateSequenceDto,
  ) {
    return this.sequences.update(type, dto, user.userId);
  }
}
