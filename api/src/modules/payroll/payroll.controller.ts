import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import type { AccessContext } from '../../common/access';
import { Access, CurrentUser, UUIDParam } from '../../decorators';
import {
  AdjustItemDto,
  CreateRunDto,
  PayRunDto,
  UpdateSettingsDto,
} from './dtos/payroll.dto';
import { PayrollRunsService } from './payroll-runs.service';
import { PayrollSettingsService } from './payroll-settings.service';

/** Payroll workflow endpoints (contracts/business-rules.md). */
@ApiTags('payroll')
@ApiBearerAuth()
@Controller('payroll')
export class PayrollController {
  constructor(private readonly runs: PayrollRunsService) {}

  @Post('runs')
  @Access('admin')
  createRun(@CurrentUser() user: AccessContext, @Body() dto: CreateRunDto) {
    return this.runs.createRun(user, dto.period);
  }

  @Patch('runs/:id/items/:itemId')
  @Access('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  async adjustItem(
    @CurrentUser() user: AccessContext,
    @Param('id') id: string,
    @Param('itemId') itemId: string,
    @Body() dto: AdjustItemDto,
  ): Promise<void> {
    await this.runs.adjustItem(user, id, itemId, dto);
  }

  @Post('runs/:id/approve')
  @Access('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  async approveRun(
    @CurrentUser() user: AccessContext,
    @UUIDParam() id: string,
  ): Promise<void> {
    await this.runs.approveRun(user, id);
  }

  @Post('runs/:id/pay')
  @Access('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  async payRun(
    @CurrentUser() user: AccessContext,
    @UUIDParam() id: string,
    @Body() dto: PayRunDto,
  ): Promise<void> {
    await this.runs.payRun(user, id, dto.paymentReference);
  }
}

/** Payroll reads at the resource paths (resources.md), scoped by access. */
@ApiTags('payroll')
@ApiBearerAuth()
@Controller()
export class PayrollReadController {
  constructor(
    private readonly runs: PayrollRunsService,
    private readonly settings: PayrollSettingsService,
  ) {}

  @Get('payroll-runs')
  listRuns(@CurrentUser() user: AccessContext) {
    return this.runs.listRuns(user);
  }

  @Get('payroll-items')
  listItems(@CurrentUser() user: AccessContext) {
    return this.runs.listItems(user);
  }

  @Get('payroll-settings')
  @Access('admin')
  getSettings() {
    return this.settings.get();
  }

  @Patch('payroll-settings')
  @Access('admin')
  updateSettings(
    @CurrentUser() user: AccessContext,
    @Body() dto: UpdateSettingsDto,
  ) {
    return this.settings.update(dto, user.userId);
  }
}
