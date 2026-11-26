import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import {
  BaseCrudService,
  type ResourcePolicy,
  type WriteContext,
} from '../../common/crud';
import { PaymentEntity } from './entities/payment.entity';
import { InvoicesService } from './invoices.service';

/** payments: staff manage; delete is admin-only (resources.md). */
export const PAYMENT_POLICY: ResourcePolicy = {
  read: ['staff'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: ['staff'],
};

@Injectable()
export class PaymentsService extends BaseCrudService<PaymentEntity> {
  constructor(
    dataSource: DataSource,
    private readonly invoices: InvoicesService,
  ) {
    super(dataSource, {
      entity: PaymentEntity,
      policy: PAYMENT_POLICY,
      searchColumns: ['reference'],
    });
  }

  // reconcile_invoice_payments: any payment write re-reconciles the parent invoice.
  private async reconcile(
    invoiceId: string | null,
    write: WriteContext,
  ): Promise<void> {
    if (invoiceId) {
      await this.invoices.reconcilePayments(write, invoiceId);
    }
  }

  protected async afterCreate(
    created: PaymentEntity,
    write: WriteContext,
  ): Promise<void> {
    await this.reconcile(created.invoiceId, write);
  }

  protected async afterUpdate(
    before: PaymentEntity,
    after: PaymentEntity,
    write: WriteContext,
  ): Promise<void> {
    await this.reconcile(after.invoiceId, write);
    if (before.invoiceId && before.invoiceId !== after.invoiceId) {
      await this.reconcile(before.invoiceId, write);
    }
  }

  protected async afterRemove(
    row: PaymentEntity,
    write: WriteContext,
  ): Promise<void> {
    await this.reconcile(row.invoiceId, write);
  }
}
