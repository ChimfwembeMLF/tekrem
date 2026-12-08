import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { PublicRoute } from '../../decorators';
import { AuthThrottlerGuard } from '../../guards';
import {
  CreatePublicTicketDto,
  LookupPublicTicketDto,
} from './dtos/public-ticket.dto';
import { SupportTicketsService } from './support-tickets.service';

/**
 * Public, unauthenticated support intake for the embeddable widget. Rate-limited like the
 * other public endpoints; ownership/scoping does not apply (anonymous by email).
 */
@ApiTags('support')
@Controller('support')
export class SupportPublicController {
  constructor(private readonly tickets: SupportTicketsService) {}

  @Post('public')
  @PublicRoute()
  @UseGuards(AuthThrottlerGuard)
  @ApiOperation({ summary: 'Submit a support ticket anonymously (embed widget).' })
  submit(@Body() dto: CreatePublicTicketDto) {
    return this.tickets.createPublic(dto);
  }

  @Post('public/status')
  @PublicRoute()
  @UseGuards(AuthThrottlerGuard)
  @ApiOperation({ summary: 'Look up a ticket status by reference + email (embed widget).' })
  status(@Body() dto: LookupPublicTicketDto) {
    return this.tickets.lookupPublic(dto.reference, dto.email);
  }
}
