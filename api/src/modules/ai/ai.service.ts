import Anthropic from '@anthropic-ai/sdk';
import { Injectable, Logger } from '@nestjs/common';

import { PriorityLevel } from '../../constants';
import { IntegrationSettingsService } from '../integration-settings/integration-settings.service';

export interface StructuredSupport {
  subject: string;
  priority: PriorityLevel;
  description: string;
}

export interface DocPage {
  title: string;
  content: string;
}

export interface GeneratedDocSet {
  technical: DocPage[];
  user: DocPage[];
}

export interface ProjectDocContext {
  name: string;
  projectType?: string | null;
  client?: string | null;
  description?: string | null;
  repoUrl?: string | null;
  /** Optional free-text the user adds to steer the output. */
  instructions?: string | null;
  /** Optional distilled GitHub repository context to ground the technical docs. */
  repoContext?: string | null;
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
    const raw = await this.complete({
      maxTokens: 600,
      system:
        'You turn a customer support message into a concise structured ticket for an IT & ' +
        'creative services company (Tekrem). Reply with ONLY a JSON object, no prose, shaped ' +
        'as {"subject": string (max 80 chars), "priority": "low"|"medium"|"high"|"urgent", ' +
        '"description": string (a tidied, complete restatement of the request in the ' +
        "customer's voice)}. Infer priority from urgency and business impact.",
      user: category
        ? `Category: ${category}\n\nMessage:\n${text}`
        : `Message:\n${text}`,
    });
    if (raw === null) return null;
    return this.parse(raw, text);
  }

  /**
   * Generate a starter documentation set for a project: a set of technical pages and a set of
   * user-manual pages, each as Markdown. Returns null when AI is not configured or on failure.
   */
  async draftProjectDocs(
    ctx: ProjectDocContext,
  ): Promise<GeneratedDocSet | null> {
    const facts = [
      `Project name: ${ctx.name}`,
      ctx.projectType ? `Type: ${ctx.projectType}` : null,
      ctx.client ? `Client: ${ctx.client}` : null,
      ctx.repoUrl ? `Repository: ${ctx.repoUrl}` : null,
      ctx.description ? `Description:\n${ctx.description}` : null,
      ctx.instructions ? `Extra instructions:\n${ctx.instructions}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    const userContent = ctx.repoContext
      ? `Project facts:\n${facts}\n\n=== Repository context (ground technical docs in this) ===\n${ctx.repoContext}`
      : `Project facts:\n${facts}`;

    const raw = await this.complete({
      maxTokens: 6000,
      system:
        'You are a senior technical writer at Tekrem, a Zambian IT & creative-services company. ' +
        'Produce a starter documentation set for the given project. Return ONLY a JSON object, ' +
        'no prose or code fences, shaped as ' +
        '{"technical": [{"title": string, "content": string}], "user": [{"title": string, "content": string}]}. ' +
        '"technical" holds 3-6 pages for engineers (e.g. Overview, Architecture, Setup & Deployment, ' +
        'API / Data model, Testing). "user" holds 2-4 pages of an end-user manual written in plain, ' +
        'friendly language (e.g. Getting Started, Everyday Tasks, Troubleshooting & FAQ). ' +
        'Each "content" value is GitHub-flavored Markdown using headings, lists, tables and code blocks ' +
        'where helpful. When repository context is provided, ground the technical docs in the actual ' +
        'file tree, manifests, README and commits (real paths, scripts, dependencies and stack). ' +
        'Be concrete and specific; where a detail is unknown, add a clearly marked TODO placeholder ' +
        'rather than inventing specifics. Keep each page focused.',
      user: userContent,
    });
    if (raw === null) return null;
    return this.parseDocSet(raw);
  }

  /**
   * Default API base URLs for OpenAI-compatible providers. The admin can override any of these
   * with the `ai.baseUrl` setting (useful for self-hosted gateways or new providers).
   */
  private static readonly DEFAULT_BASE_URLS: Record<string, string> = {
    openai: 'https://api.openai.com/v1',
    deepseek: 'https://api.deepseek.com',
    gemini: 'https://generativelanguage.googleapis.com/v1beta/openai',
    groq: 'https://api.groq.com/openai/v1',
    mistral: 'https://api.mistral.ai/v1',
    openrouter: 'https://openrouter.ai/api/v1',
    together: 'https://api.together.xyz/v1',
    xai: 'https://api.x.ai/v1',
  };

  /** A sensible default model per provider when `ai.model` is not set. */
  private static readonly DEFAULT_MODELS: Record<string, string> = {
    anthropic: 'claude-opus-5-5',
    openai: 'gpt-4o',
    deepseek: 'deepseek-chat',
    gemini: 'gemini-2.0-flash',
    groq: 'llama-3.3-70b-versatile',
    mistral: 'mistral-large-latest',
    xai: 'grok-2-latest',
  };

  /**
   * Provider-agnostic text completion. Routes to the Anthropic SDK when the configured provider is
   * `anthropic` (the default), otherwise speaks the OpenAI chat-completions API over HTTP — which
   * covers DeepSeek, Gemini (OpenAI-compatible endpoint), OpenAI, Groq, Mistral, xAI, OpenRouter
   * and most gateways. Returns null when no key is configured or on any failure, so callers fall
   * back gracefully.
   */
  private async complete(opts: {
    system: string;
    user: string;
    maxTokens: number;
  }): Promise<string | null> {
    const apiKey = await this.settings.resolve('ai.apiKey');
    if (!apiKey) return null;
    const providerRaw = (
      (await this.settings.resolve('ai.provider')) || 'anthropic'
    )
      .trim()
      .toLowerCase();
    const provider = providerRaw === 'google' ? 'gemini' : providerRaw;
    const model =
      (await this.settings.resolve('ai.model')) ||
      AiService.DEFAULT_MODELS[provider] ||
      'claude-opus-5-5';

    try {
      if (provider === 'anthropic') {
        const client = new Anthropic({ apiKey });
        const response = await client.messages.create({
          model,
          max_tokens: opts.maxTokens,
          system: opts.system,
          messages: [{ role: 'user', content: opts.user }],
        });
        const block = response.content.find((b) => b.type === 'text');
        return block && block.type === 'text' ? block.text : '';
      }

      const baseUrl = (
        (await this.settings.resolve('ai.baseUrl')) ||
        AiService.DEFAULT_BASE_URLS[provider] ||
        'https://api.openai.com/v1'
      ).replace(/\/+$/, '');

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 60000);
      try {
        const res = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            max_tokens: opts.maxTokens,
            messages: [
              { role: 'system', content: opts.system },
              { role: 'user', content: opts.user },
            ],
          }),
          signal: controller.signal,
        });
        if (!res.ok) {
          const detail = await res.text().catch(() => '');
          this.logger.warn(
            `AI provider ${provider} returned ${res.status}: ${detail.slice(0, 300)}`,
          );
          return null;
        }
        const data = (await res.json()) as {
          choices?: { message?: { content?: string } }[];
        };
        return data.choices?.[0]?.message?.content ?? '';
      } finally {
        clearTimeout(timeout);
      }
    } catch (error) {
      this.logger.warn(`AI completion failed (${provider}): ${String(error)}`);
      return null;
    }
  }

  private parseDocSet(raw: string): GeneratedDocSet | null {
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      const data = JSON.parse(match[0]) as Record<string, unknown>;
      const clean = (arr: unknown, max: number): DocPage[] =>
        (Array.isArray(arr) ? arr : [])
          .map((p) => p as Record<string, unknown>)
          .filter(
            (p) =>
              typeof p?.title === 'string' && typeof p?.content === 'string',
          )
          .slice(0, max)
          .map((p) => ({
            title: (p.title as string).trim().slice(0, 120) || 'Untitled',
            content: (p.content as string).trim().slice(0, 20000),
          }));
      const technical = clean(data.technical, 6);
      const user = clean(data.user, 4);
      if (technical.length === 0 && user.length === 0) return null;
      return { technical, user };
    } catch {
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
