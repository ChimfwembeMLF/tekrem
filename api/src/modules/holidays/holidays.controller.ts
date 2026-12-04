import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { Access, UUIDParam } from '../../decorators';
import { CreateHolidayDto } from './dtos/holiday.dto';
import { HolidaysService } from './holidays.service';

/** Public-holiday calendar. Everyone reads; admins edit. */
@ApiTags('holidays')
@ApiBearerAuth()
@Controller('holidays')
export class HolidaysController {
  constructor(private readonly holidays: HolidaysService) {}

  @Get()
  @Access('staff')
  list() {
    return this.holidays.list();
  }

  @Post()
  @Access('admin')
  create(@Body() dto: CreateHolidayDto) {
    return this.holidays.create(dto.date, dto.name);
  }

  @Delete(':id')
  @Access('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@UUIDParam() id: string): Promise<void> {
    await this.holidays.remove(id);
  }
}
