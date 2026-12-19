import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { InvoiceEntity } from '../finance/entities/invoice.entity';
import { PaymentEntity } from '../finance/entities/payment.entity';
import { FinanceModule } from '../finance/finance.module';
import { RelayPaymentIntentEntity } from './entities/relay-payment-intent.entity';
import {
  RelayIntentController,
  RelayPayController,
} from './relay-pay.controller';
import { RelayPaymentsService } from './relay-payments.service';
import { RelayService } from './relay.service';
import { RelayWebhookController } from './relay-webhook.controller';

/**
 * Mobile-money payments via Relay. Depends on FinanceModule for {@link InvoicesService} (payment
 * reconciliation) and on the global IntegrationSettings for runtime-resolved Relay credentials.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      RelayPaymentIntentEntity,
      InvoiceEntity,
      PaymentEntity,
    ]),
    FinanceModule,
  ],
  controllers: [
    RelayPayController,
    RelayIntentController,
    RelayWebhookController,
  ],
  providers: [RelayService, RelayPaymentsService],
  exports: [RelayService],
})
export class PaymentsModule {}
