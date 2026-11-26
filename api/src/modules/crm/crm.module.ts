import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { createCrudController } from '../../common/crud';
import { CreateClientDto, UpdateClientDto } from './dtos/client.dto';
import { CreateLeadDto, UpdateLeadDto } from './dtos/lead.dto';
import { ClientEntity } from './entities/client.entity';
import { LeadEntity } from './entities/lead.entity';
import { CLIENT_POLICY, ClientsService } from './clients.service';
import { LEAD_POLICY, LeadsService } from './leads.service';

@Module({
  imports: [TypeOrmModule.forFeature([ClientEntity, LeadEntity])],
  controllers: [
    createCrudController({
      path: 'clients',
      policy: CLIENT_POLICY,
      service: ClientsService,
      createDto: CreateClientDto,
      updateDto: UpdateClientDto,
    }),
    createCrudController({
      path: 'leads',
      policy: LEAD_POLICY,
      service: LeadsService,
      createDto: CreateLeadDto,
      updateDto: UpdateLeadDto,
    }),
  ],
  providers: [ClientsService, LeadsService],
  exports: [ClientsService, LeadsService],
})
export class CrmModule {}
