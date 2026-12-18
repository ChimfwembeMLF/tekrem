import { Body, Controller, Logger, Post, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { PublicRoute } from '../../decorators';
import { AuthThrottlerGuard } from '../../guards';
import { AiCompletionError, AiService } from '../ai/ai.service';
import {
  AssistSupportDto,
  CreatePublicTicketDto,
  LookupPublicTicketDto,
  SupportChatDto,
} from './dtos/public-ticket.dto';
import { SupportTicketsService } from './support-tickets.service';

/**
 * Public, unauthenticated support intake for the embeddable widget. Rate-limited like the
 * other public endpoints; ownership/scoping does not apply (anonymous by email).
 */
@ApiTags('support')
@Controller('support')
export class SupportPublicController {
  private readonly logger = new Logger(SupportPublicController.name);

  constructor(
    private readonly tickets: SupportTicketsService,
    private readonly ai: AiService,
  ) {}

  @Post('public/chat')
  @PublicRoute()
  @UseGuards(AuthThrottlerGuard)
  @ApiOperation({
    summary: 'Chat with the support assistant (embed widget / portal).',
  })
  async chat(@Body() dto: SupportChatDto) {
    const FALLBACK =
      "I'm having trouble answering right now. Please tap “Raise a ticket” and our team will follow up with you directly.";
    try {
      const reply = await this.ai.supportChat(dto.messages);
      // AI not configured, or the model returned nothing useful → degrade gracefully.
      if (!reply) return { reply: FALLBACK, degraded: true as const };
      return { reply, degraded: false as const };
    } catch (error) {
      // Never surface a provider error to an anonymous customer — log it and fall back.
      if (error instanceof AiCompletionError) {
        this.logger.warn(`support chat failed: ${error.message}`);
        return { reply: FALLBACK, degraded: true as const };
      }
      throw error;
    }
  }

  @Post('public/assist')
  @PublicRoute()
  @UseGuards(AuthThrottlerGuard)
  @ApiOperation({
    summary: 'Turn a free-text message into a draft ticket (AI, embed widget).',
  })
  async assist(@Body() dto: AssistSupportDto) {
    const draft = await this.ai.structureSupport(dto.text, dto.category);
    return draft ? { ok: true as const, ...draft } : { ok: false as const };
  }

  @Post('public')
  @PublicRoute()
  @UseGuards(AuthThrottlerGuard)
  @ApiOperation({
    summary: 'Submit a support ticket anonymously (embed widget).',
  })
  submit(@Body() dto: CreatePublicTicketDto) {
    return this.tickets.createPublic(dto);
  }

  @Post('public/status')
  @PublicRoute()
  @UseGuards(AuthThrottlerGuard)
  @ApiOperation({
    summary: 'Look up a ticket status by reference + email (embed widget).',
  })
  status(@Body() dto: LookupPublicTicketDto) {
    return this.tickets.lookupPublic(dto.reference, dto.email);
  }
}
