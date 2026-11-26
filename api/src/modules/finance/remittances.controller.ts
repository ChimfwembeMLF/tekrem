import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiTags } from '@nestjs/swagger';

import { Access } from '../../decorators';
import { RemitDto } from './dtos/remit.dto';
import { RemittancesService } from './remittances.service';

/** POST /finance/remittances — settle a statutory remittance (admin, business-rules.md). */
@ApiTags('finance')
@ApiBearerAuth()
@Access('admin')
@Controller('finance/remittances')
export class RemittancesController {
  constructor(private readonly service: RemittancesService) {}

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Remittance posted.' })
  async remit(@Body() dto: RemitDto): Promise<void> {
    await this.service.remit(dto.entryId, dto.reference);
  }
}
