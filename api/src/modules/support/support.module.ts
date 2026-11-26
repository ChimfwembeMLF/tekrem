import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { createCrudController } from '../../common/crud';
import {
  CreateSupportTicketDto,
  UpdateSupportTicketDto,
} from './dtos/support-ticket.dto';
import { SupportTicketEntity } from './entities/support-ticket.entity';
import {
  SUPPORT_TICKET_POLICY,
  SupportTicketsService,
} from './support-tickets.service';

@Module({
  imports: [TypeOrmModule.forFeature([SupportTicketEntity])],
  controllers: [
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
