import {
  Body,
  Controller,
  Logger,
  Post,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { Access } from '../../decorators';
import { AiCompletionError, AiService } from '../ai/ai.service';
import { AssistTicketDto } from './dtos/support-ticket.dto';

/**
 * Staff-only agent-assist for support tickets: summarise the request, draft a reply and recommend
 * a priority/category. Authenticated (global AccessGuard) and limited to staff. A provider error is
 * surfaced as 503 with the real reason (unlike the public chat, which degrades silently).
 */
@ApiTags('support')
@Controller('support-tickets')
export class SupportAiController {
  private readonly logger = new Logger(SupportAiController.name);

  constructor(private readonly ai: AiService) {}

  @Post('assist')
  @Access('staff')
  @ApiOperation({
    summary:
      'Summarise a ticket, draft a reply and recommend triage (AI, staff).',
  })
  async assist(@Body() dto: AssistTicketDto) {
    try {
      const result = await this.ai.assistTicket(dto);
      if (!result) {
        throw new ServiceUnavailableException(
          'AI is not configured, or no suggestion could be generated. Check the AI integration settings.',
        );
      }
      return result;
    } catch (error) {
      if (error instanceof AiCompletionError) {
        this.logger.warn(`ticket assist failed: ${error.message}`);
        throw new ServiceUnavailableException(
          `${error.message} — check the AI provider, model and API key in Settings → Integrations.`,
        );
      }
      throw error;
    }
  }
}
