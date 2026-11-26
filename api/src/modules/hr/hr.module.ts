import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { createCrudController } from '../../common/crud';
import { EmployeeEntity } from './entities/employee.entity';
import { TimesheetEntity } from './entities/timesheet.entity';
import { HrWeekEntity } from './entities/hr-week.entity';
import { LeaveRequestEntity } from './entities/leave-request.entity';
import { EMPLOYEE_POLICY, EmployeesService } from './employees.service';
import { TIMESHEET_POLICY, TimesheetsService } from './timesheets.service';
import { HR_WEEK_POLICY, HrWeeksService } from './hr-weeks.service';
import {
  LEAVE_REQUEST_POLICY,
  LeaveRequestsService,
} from './leave-requests.service';
import { HrOverviewService } from './hr-overview.service';
import { HrController } from './hr.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      EmployeeEntity,
      TimesheetEntity,
      HrWeekEntity,
      LeaveRequestEntity,
    ]),
  ],
  controllers: [
    HrController,
    // Owner/admin reads (list + get); writes are the HR workflow endpoints above.
    createCrudController({
      path: 'employees',
      policy: EMPLOYEE_POLICY,
      service: EmployeesService,
    }),
    createCrudController({
      path: 'timesheets',
      policy: TIMESHEET_POLICY,
      service: TimesheetsService,
    }),
    createCrudController({
      path: 'hr-weeks',
      policy: HR_WEEK_POLICY,
      service: HrWeeksService,
    }),
    createCrudController({
      path: 'leave-requests',
      policy: LEAVE_REQUEST_POLICY,
      service: LeaveRequestsService,
    }),
  ],
  providers: [
    EmployeesService,
    TimesheetsService,
    HrWeeksService,
    LeaveRequestsService,
    HrOverviewService,
  ],
  exports: [
    EmployeesService,
    TimesheetsService,
    HrWeeksService,
    LeaveRequestsService,
  ],
})
export class HrModule {}
