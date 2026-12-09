import Anthropic from '@anthropic-ai/sdk';
import { Injectable, Logger } from '@nestjs/common';

import { PriorityLevel } from '../../constants';
import { IntegrationSettingsService } from '../integration-settings/integration-settings.service';

export interface StructuredSupport {
  subject: string;
  priority: PriorityLevel;
  description: string;
}

/**
 * Thin wrapper over the Anthropic API. Config (key + model) is resolved at call time via
 * {@link IntegrationSettingsService} (admin DB settings first, env fallback); when no key is set
 * calls return null so callers fall back gracefully instead of failing.
 */
@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(private readonly settings: IntegrationSettingsService) {}

  /** True when an Anthropic key is configured (DB or env). */
  async isEnabled(): Promise<boolean> {
    return !!(await this.settings.resolve('ai.apiKey'));
  }

  /** Turn a free-text support message into a structured ticket. Returns null on any failure. */
  async structureSupport(
    text: string,
    category?: string,
  ): Promise<StructuredSupport | null> {
    const apiKey = await this.settings.resolve('ai.apiKey');
    if (!apiKey) return null;
    const model =
      (await this.settings.resolve('ai.model')) || 'claude-opus-5-5';
    const client = new Anthropic({ apiKey });
    try {
      const response = await client.messages.create({
        model,
        max_tokens: 600,
        system:
          'You turn a customer support message into a concise structured ticket for an IT & ' +
          'creative services company (Tekrem). Reply with ONLY a JSON object, no prose, shaped ' +
          'as {"subject": string (max 80 chars), "priority": "low"|"medium"|"high"|"urgent", ' +
          '"description": string (a tidied, complete restatement of the request in the ' +
          "customer's voice)}. Infer priority from urgency and business impact.",
        messages: [
          {
            role: 'user',
            content: category
              ? `Category: ${category}\n\nMessage:\n${text}`
              : `Message:\n${text}`,
          },
        ],
      });
      const block = response.content.find((b) => b.type === 'text');
      const raw = block && block.type === 'text' ? block.text : '';
      return this.parse(raw, text);
    } catch (error) {
      this.logger.warn(`structureSupport failed: ${String(error)}`);
      return null;
    }
  }

  private parse(raw: string, fallbackText: string): StructuredSupport | null {
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      const data = JSON.parse(match[0]) as Record<string, unknown>;
      const subject =
        typeof data.subject === 'string' && data.subject.trim()
          ? data.subject.trim().slice(0, 80)
          : fallbackText.trim().slice(0, 80);
      const priority = Object.values(PriorityLevel).includes(
        data.priority as PriorityLevel,
      )
        ? (data.priority as PriorityLevel)
        : PriorityLevel.MEDIUM;
      const description =
        typeof data.description === 'string' && data.description.trim()
          ? data.description.trim().slice(0, 5000)
          : fallbackText.trim().slice(0, 5000);
      return { subject, priority, description };
    } catch {
      return null;
    }
  }
}
