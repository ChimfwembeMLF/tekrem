import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { createCrudController } from '../../common/crud';
import { AiModule } from '../ai/ai.module';
import { MailModule } from '../mail/mail.module';
import {
  CreateSupportTicketDto,
  UpdateSupportTicketDto,
} from './dtos/support-ticket.dto';
import { SupportTicketEntity } from './entities/support-ticket.entity';
import {
  SUPPORT_TICKET_POLICY,
  SupportTicketsService,
} from './support-tickets.service';
import { SupportAiController } from './support-ai.controller';
import { SupportPublicController } from './support-public.controller';

@Module({
  imports: [TypeOrmModule.forFeature([SupportTicketEntity]), AiModule, MailModule],
  controllers: [
    SupportPublicController,
    SupportAiController,
    createCrudController({
      path: 'support-tickets',
      policy: SUPPORT_TICKET_POLICY,
      service: SupportTicketsService,
      createDto: CreateSupportTicketDto,
      updateDto: UpdateSupportTicketDto,
    }),
  ],
  providers: [SupportTicketsService],
  exports: [SupportTicketsService],
})
export class SupportModule {}
