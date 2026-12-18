import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';

import type { AccessContext } from '../../common/access';
import { Access, CurrentUser, PublicRoute } from '../../decorators';
import { AiService } from '../ai/ai.service';
import { IntegrationSettingsService } from '../integration-settings/integration-settings.service';
import { UpdateIntegrationsDto } from './dtos/update-integrations.dto';

/**
 * Admin-configurable integration settings (SMS, email, AI, Google). Values resolve DB-first with
 * an env fallback; secret values are never returned — only whether each is set and from where.
 */
@ApiTags('integrations')
@Controller('integrations')
export class IntegrationsController {
  constructor(
    private readonly settings: IntegrationSettingsService,
    private readonly ai: AiService,
  ) {}

  @Get()
  @ApiBearerAuth()
  @Access('admin')
  @ApiOkResponse({
    description: 'Status of every integration setting (no secret values).',
  })
  list() {
    return this.settings.listStatus();
  }

  @Patch()
  @ApiBearerAuth()
  @Access('admin')
  @ApiOkResponse({
    description: 'The refreshed settings status after applying the patch.',
  })
  async update(
    @Body() dto: UpdateIntegrationsDto,
    @CurrentUser() user: AccessContext,
  ) {
    await this.settings.update(dto.settings, user.userId);
    return this.settings.listStatus();
  }

  /** Verify the configured AI key against the provider and list the models it can access. */
  @Get('ai/verify')
  @ApiBearerAuth()
  @Access('admin')
  @ApiOkResponse({
    description:
      'Whether the AI key works, the models it can access, and any rate-limit headers.',
  })
  verifyAi() {
    return this.ai.verify();
  }

  /** Non-secret config the browser needs before sign-in (e.g. the Google client ID). */
  @Get('public-config')
  @PublicRoute()
  @ApiOkResponse({
    schema: {
      properties: { googleClientId: { type: 'string', nullable: true } },
    },
  })
  async publicConfig() {
    return {
      googleClientId: (await this.settings.resolve('google.clientId')) ?? null,
    };
  }
}
