import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { createCrudController } from '../../common/crud';
import { CreateInvoiceDto, UpdateInvoiceDto } from './dtos/invoice.dto';
import {
  CreateInvoiceItemDto,
  UpdateInvoiceItemDto,
} from './dtos/invoice-item.dto';
import { CreatePaymentDto, UpdatePaymentDto } from './dtos/payment.dto';
import { CreateExpenseDto, UpdateExpenseDto } from './dtos/expense.dto';
import { InvoiceEntity } from './entities/invoice.entity';
import { InvoiceItemEntity } from './entities/invoice-item.entity';
import { PaymentEntity } from './entities/payment.entity';
import { ExpenseEntity } from './entities/expense.entity';
import { FinanceLedgerEntryEntity } from './entities/finance-ledger-entry.entity';
import { INVOICE_POLICY, InvoicesService } from './invoices.service';
import {
  INVOICE_ITEM_POLICY,
  InvoiceItemsService,
} from './invoice-items.service';
import { PAYMENT_POLICY, PaymentsService } from './payments.service';
import { EXPENSE_POLICY, ExpensesService } from './expenses.service';
import {
  FINANCE_LEDGER_POLICY,
  FinanceLedgerService,
} from './finance-ledger.service';
import { RemittancesService } from './remittances.service';
import { RemittancesController } from './remittances.controller';
import { InvoicesPortalController } from './invoices-portal.controller';
import { InvoicesAdminController } from './invoices-admin.controller';
import { OverdueInvoiceScheduler } from './invoice-scheduler.service';
import { MailModule } from '../mail/mail.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      InvoiceEntity,
      InvoiceItemEntity,
      PaymentEntity,
      ExpenseEntity,
      FinanceLedgerEntryEntity,
    ]),
    MailModule,
  ],
  controllers: [
    createCrudController({
      path: 'invoices',
      policy: INVOICE_POLICY,
      service: InvoicesService,
      createDto: CreateInvoiceDto,
      updateDto: UpdateInvoiceDto,
    }),
    createCrudController({
      path: 'invoice-items',
      policy: INVOICE_ITEM_POLICY,
      service: InvoiceItemsService,
      createDto: CreateInvoiceItemDto,
      updateDto: UpdateInvoiceItemDto,
    }),
    createCrudController({
      path: 'payments',
      policy: PAYMENT_POLICY,
      service: PaymentsService,
      createDto: CreatePaymentDto,
      updateDto: UpdatePaymentDto,
    }),
    createCrudController({
      path: 'expenses',
      policy: EXPENSE_POLICY,
      service: ExpensesService,
      createDto: CreateExpenseDto,
      updateDto: UpdateExpenseDto,
    }),
    createCrudController({
      path: 'finance-ledger',
      policy: FINANCE_LEDGER_POLICY,
      service: FinanceLedgerService,
    }),
    RemittancesController,
    InvoicesPortalController,
    InvoicesAdminController,
  ],
  providers: [
    InvoicesService,
    InvoiceItemsService,
    PaymentsService,
    ExpensesService,
    FinanceLedgerService,
    RemittancesService,
    OverdueInvoiceScheduler,
  ],
  exports: [
    InvoicesService,
    InvoiceItemsService,
    PaymentsService,
    ExpensesService,
    FinanceLedgerService,
    RemittancesService,
  ],
})
export class FinanceModule {}
