import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { UserModule } from './modules/user/user.module';
import { AuthModule } from './modules/auth/auth.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { CrmModule } from './modules/crm/crm.module';
import { ProjectsModule } from './modules/projects/projects.module';
import { SalesModule } from './modules/sales/sales.module';
import { FinanceModule } from './modules/finance/finance.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { ProcurementModule } from './modules/procurement/procurement.module';
import { ProductionModule } from './modules/production/production.module';
import { AssetsModule } from './modules/assets/assets.module';
import { SupportModule } from './modules/support/support.module';
import { ApprovalsModule } from './modules/approvals/approvals.module';
import { HrModule } from './modules/hr/hr.module';
import { PayrollModule } from './modules/payroll/payroll.module';
import { OrganizationModule } from './modules/organization/organization.module';
import { DocumentsModule } from './modules/documents/documents.module';
import { HolidaysModule } from './modules/holidays/holidays.module';
import { IntegrationsModule } from './modules/integrations/integrations.module';
import { SmsModule } from './modules/sms/sms.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { IntegrationSettingsModule } from './modules/integration-settings/integration-settings.module';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { AccessGuard, JwtAuthGuard } from './guards';
import { AllExceptionsFilter } from './filters/http-exception.filter';
import { typeOrmConfigFactory } from './database/ormconfig';
import { validate } from './config/env.validation';

process.env.NODE_ENV ??= 'development';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [`.env.${process.env.NODE_ENV}`, '.env'],
      validate,
    }),
    ScheduleModule.forRoot(),
    IntegrationSettingsModule,
    SmsModule,
    DashboardModule,
    AuthModule,
    NotificationsModule,
    UserModule,
    CrmModule,
    ProjectsModule,
    SalesModule,
    FinanceModule,
    PaymentsModule,
    InventoryModule,
    ProcurementModule,
    ProductionModule,
    AssetsModule,
    SupportModule,
    ApprovalsModule,
    HrModule,
    PayrollModule,
    OrganizationModule,
    DocumentsModule,
    HolidaysModule,
    IntegrationsModule,
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: typeOrmConfigFactory,
    }),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    // Order matters: authenticate first, then check the access level.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: AccessGuard },
  ],
})
export class AppModule {}
