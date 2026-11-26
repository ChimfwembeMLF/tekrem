import {
  Body,
  Controller,
  Delete,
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
  EmploymentDto,
  LinkEmployeeDto,
  LogTimeDto,
  OnboardDto,
  RequestLeaveDto,
  ReviewLeaveDto,
  ReviewWeekDto,
} from './dtos/hr.dto';
import { EmployeesService } from './employees.service';
import { TimesheetsService } from './timesheets.service';
import { HrWeeksService } from './hr-weeks.service';
import { LeaveRequestsService } from './leave-requests.service';
import { HrOverviewService } from './hr-overview.service';

/** HR workflow endpoints (contracts/business-rules.md). Reads live at the resource paths. */
@ApiTags('hr')
@ApiBearerAuth()
@Controller('hr')
export class HrController {
  constructor(
    private readonly employees: EmployeesService,
    private readonly timesheets: TimesheetsService,
    private readonly weeks: HrWeeksService,
    private readonly leave: LeaveRequestsService,
    private readonly overview: HrOverviewService,
  ) {}

  @Get('overview')
  @Access('staff')
  getOverview(@CurrentUser() user: AccessContext) {
    return this.overview.getOverview(user);
  }

  @Post('employees/onboard')
  @Access('admin')
  onboard(@Body() dto: OnboardDto) {
    return this.employees.onboard(dto);
  }

  @Patch('employees/:id/employment')
  @Access('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  async setEmployment(
    @UUIDParam() id: string,
    @Body() dto: EmploymentDto,
  ): Promise<void> {
    await this.employees.setEmployment(id, dto.status);
  }

  @Post('employees/:id/link')
  @Access('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  async link(
    @UUIDParam() id: string,
    @Body() dto: LinkEmployeeDto,
  ): Promise<void> {
    await this.employees.link(id, dto.userId);
  }

  @Post('timesheets')
  @Access('staff')
  logTime(@CurrentUser() user: AccessContext, @Body() dto: LogTimeDto) {
    return this.timesheets.logTime(user, dto);
  }

  @Delete('timesheets/:id')
  @Access('staff')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeTime(
    @CurrentUser() user: AccessContext,
    @UUIDParam() id: string,
  ): Promise<void> {
    await this.timesheets.removeTime(user, id);
  }

  @Post('weeks/:weekStart/submit')
  @Access('staff')
  @HttpCode(HttpStatus.NO_CONTENT)
  async submitWeek(
    @CurrentUser() user: AccessContext,
    @Param('weekStart') weekStart: string,
  ): Promise<void> {
    await this.weeks.submitWeek(user, weekStart);
  }

  @Post('weeks/:id/review')
  @Access('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  async reviewWeek(
    @CurrentUser() user: AccessContext,
    @UUIDParam() id: string,
    @Body() dto: ReviewWeekDto,
  ): Promise<void> {
    await this.weeks.reviewWeek(user, id, dto.decision, dto.note);
  }

  @Post('leave-requests')
  @Access('staff')
  requestLeave(
    @CurrentUser() user: AccessContext,
    @Body() dto: RequestLeaveDto,
  ) {
    return this.leave.requestLeave(user, dto);
  }

  @Post('leave-requests/:id/review')
  @Access('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  async reviewLeave(
    @CurrentUser() user: AccessContext,
    @UUIDParam() id: string,
    @Body() dto: ReviewLeaveDto,
  ): Promise<void> {
    await this.leave.reviewLeave(user, id, dto.decision, dto.note);
  }

  @Post('leave-requests/:id/cancel')
  @Access('staff')
  @HttpCode(HttpStatus.NO_CONTENT)
  async cancelLeave(
    @CurrentUser() user: AccessContext,
    @UUIDParam() id: string,
  ): Promise<void> {
    await this.leave.cancelLeave(user, id);
  }
}
