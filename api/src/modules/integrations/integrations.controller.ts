import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { Access } from '../../decorators';

/**
 * Read-only status of platform integrations configured via API environment variables
 * (ops-managed). Never returns secrets — only whether each is configured and non-secret hints.
 */
@ApiTags('integrations')
@ApiBearerAuth()
@Controller('integrations')
export class IntegrationsController {
  constructor(private readonly config: ConfigService) {}

  @Get()
  @Access('admin')
  get() {
    const resend = !!this.config.get<string>('RESEND_API_KEY');
    const mailHost = this.config.get<string>('MAIL_HOST');
    return {
      email: {
        configured: resend || !!mailHost,
        provider: resend ? 'Resend' : mailHost ? 'SMTP' : null,
        from: this.config.get<string>('MAIL_FROM') ?? null,
      },
      google: {
        configured: !!this.config.get<string>('GOOGLE_CLIENT_ID'),
      },
      ai: {
        configured: !!this.config.get<string>('ANTHROPIC_API_KEY'),
        model: this.config.get<string>('AI_MODEL') ?? null,
      },
    };
  }
}
