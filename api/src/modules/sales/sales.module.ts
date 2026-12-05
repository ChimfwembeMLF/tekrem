import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { createCrudController } from '../../common/crud';
import { CreateQuoteDto, UpdateQuoteDto } from './dtos/quote.dto';
import { CreateQuoteItemDto, UpdateQuoteItemDto } from './dtos/quote-item.dto';
import { QuoteEntity } from './entities/quote.entity';
import { QuoteItemEntity } from './entities/quote-item.entity';
import { QUOTE_POLICY, QuotesService } from './quotes.service';
import { QUOTE_ITEM_POLICY, QuoteItemsService } from './quote-items.service';
import { QuotesPortalController } from './quotes-portal.controller';

@Module({
  imports: [TypeOrmModule.forFeature([QuoteEntity, QuoteItemEntity])],
  controllers: [
    createCrudController({
      path: 'quotes',
      policy: QUOTE_POLICY,
      service: QuotesService,
      createDto: CreateQuoteDto,
      updateDto: UpdateQuoteDto,
    }),
    createCrudController({
      path: 'quote-items',
      policy: QUOTE_ITEM_POLICY,
      service: QuoteItemsService,
      createDto: CreateQuoteItemDto,
      updateDto: UpdateQuoteItemDto,
    }),
    QuotesPortalController,
  ],
  providers: [QuotesService, QuoteItemsService],
  exports: [QuotesService, QuoteItemsService],
})
export class SalesModule {}
