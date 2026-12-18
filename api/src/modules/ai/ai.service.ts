import Anthropic from '@anthropic-ai/sdk';
import { Injectable, Logger } from '@nestjs/common';

import { PriorityLevel } from '../../constants';
import { IntegrationSettingsService } from '../integration-settings/integration-settings.service';

export interface StructuredSupport {
  subject: string;
  priority: PriorityLevel;
  description: string;
}

/** One turn in a chat conversation sent to a provider. */
export interface AiChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

/** Staff agent-assist suggestion for a support ticket. */
export interface TicketAssist {
  /** A one-paragraph summary of what the customer needs. */
  summary: string;
  /** A ready-to-edit reply the agent can send to the customer. */
  suggestedReply: string;
  /** Recommended priority (one of the PriorityLevel values). */
  priority: PriorityLevel;
  /** Recommended category slug (lowercase, snake/kebab). */
  category: string;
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

/** Result of verifying the configured AI credentials against the provider. */
export interface AiVerifyResult {
  /** The key is valid and the provider answered. */
  ok: boolean;
  /** Whether an API key is configured at all. */
  configured: boolean;
  /** The resolved provider (e.g. `gemini`, `groq`, `anthropic`). */
  provider: string;
  /** The model currently selected (explicit setting or the provider default). */
  currentModel: string;
  /** Model ids the key can access, as reported by the provider's models endpoint. */
  models: string[];
  /** Best-effort rate-limit info parsed from `x-ratelimit-*` response headers, when present. */
  limits?: Record<string, string>;
  /** The real failure reason when `ok` is false. */
  error?: string;
}

/**
 * Thin wrapper over the Anthropic API. Config (key + model) is resolved at call time via
 * {@link IntegrationSettingsService} (admin DB settings first, env fallback); when no key is set
 * calls return null so callers fall back gracefully instead of failing.
 */

/**
 * Raised when a configured AI provider rejects a request (bad key, model not allowed, quota, …).
 * Carries the provider name, HTTP status and a short detail so callers can surface the real reason
 * instead of a generic failure. `status` is 0 for network/timeout errors.
 */
export class AiCompletionError extends Error {
  constructor(
    readonly provider: string,
    readonly status: number,
    readonly detail: string,
  ) {
    const where = status > 0 ? `${status}` : 'network error';
    super(`AI provider ${provider} failed (${where}): ${detail}`.slice(0, 500));
    this.name = 'AiCompletionError';
  }
}

/** Pull a human message out of an OpenAI-compatible JSON error body, falling back to raw text. */
function summariseProviderError(body: string): string {
  try {
    const parsed = JSON.parse(body) as {
      error?: { message?: string } | string;
      message?: string;
      detail?: string;
    };
    const msg =
      (typeof parsed.error === 'object'
        ? parsed.error?.message
        : parsed.error) ||
      parsed.message ||
      parsed.detail;
    if (msg) return String(msg).slice(0, 300);
  } catch {
    /* not JSON — fall through */
  }
  return (body || 'no response body').slice(0, 300);
}

/**
 * Per-operation request timeouts (ms). Long-form documentation needs far more headroom than a
 * quick classification. A `ai.timeoutMs` admin setting can override the value used for any call.
 */
export const AI_TIMEOUTS = {
  default: 60_000,
  documentation: 180_000,
} as const;

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(private readonly settings: IntegrationSettingsService) {}

  /** True when an Anthropic key is configured (DB or env). */
  async isEnabled(): Promise<boolean> {
    return !!(await this.settings.resolve('ai.apiKey'));
  }

  /**
   * Verify the configured AI credentials against the provider: confirms the key works and returns
   * the models it can access (plus any rate-limit headers the provider exposes). Lets an admin
   * validate setup and pick a valid model up front instead of discovering problems at call time.
   */
  async verify(): Promise<AiVerifyResult> {
    const apiKey = (await this.settings.resolve('ai.apiKey'))?.trim();
    const providerRaw = (
      (await this.settings.resolve('ai.provider')) || 'anthropic'
    )
      .trim()
      .toLowerCase();
    const provider = providerRaw === 'google' ? 'gemini' : providerRaw;
    const currentModel =
      (await this.settings.resolve('ai.model'))?.trim() ||
      AiService.DEFAULT_MODELS[provider] ||
      '';

    const base: AiVerifyResult = {
      ok: false,
      configured: !!apiKey,
      provider,
      currentModel,
      models: [],
    };

    if (!apiKey) {
      return { ...base, error: 'No API key is configured.' };
    }
    if (!/^[\x20-\x7e]+$/.test(apiKey)) {
      return {
        ...base,
        error:
          'The API key contains invalid (non-ASCII) characters — clear it and re-enter it.',
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);
    try {
      const { url, headers } =
        provider === 'anthropic'
          ? {
              url: 'https://api.anthropic.com/v1/models',
              headers: {
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
              },
            }
          : {
              url: `${(
                (await this.settings.resolve('ai.baseUrl')) ||
                AiService.DEFAULT_BASE_URLS[provider] ||
                'https://api.openai.com/v1'
              ).replace(/\/+$/, '')}/models`,
              headers: { Authorization: `Bearer ${apiKey}` },
            };

      const res = await fetch(url, { headers, signal: controller.signal });

      const limits: Record<string, string> = {};
      res.headers.forEach((value, key) => {
        if (key.toLowerCase().startsWith('x-ratelimit')) limits[key] = value;
      });
      const hasLimits = Object.keys(limits).length > 0;

      if (!res.ok) {
        const detail = await res.text().catch(() => '');
        return {
          ...base,
          error: `${res.status}: ${summariseProviderError(detail)}`,
          ...(hasLimits ? { limits } : {}),
        };
      }

      const data = (await res.json().catch(() => null)) as {
        data?: { id?: string }[];
        models?: { name?: string }[];
      } | null;
      const models = (
        Array.isArray(data?.data)
          ? data!.data.map((m) => m?.id)
          : Array.isArray(data?.models)
          ? data!.models.map((m) => m?.name)
          : []
      )
        .filter((id): id is string => typeof id === 'string' && id !== '')
        .map((id) => id.replace(/^models\//, ''))
        .sort();

      return {
        ...base,
        ok: true,
        models,
        ...(hasLimits ? { limits } : {}),
      };
    } catch (error) {
      const message =
        error instanceof Error && error.name === 'AbortError'
          ? 'the provider did not respond within 20s (check network reachability from the server)'
          : String(error);
      return { ...base, error: message };
    } finally {
      clearTimeout(timer);
    }
  }

  /** Turn a free-text support message into a structured ticket. Returns null on any failure. */
  async structureSupport(
    text: string,
    category?: string,
  ): Promise<StructuredSupport | null> {
    // Best-effort enrichment: never let an AI provider error block ticket creation.
    let raw: string | null;
    try {
      raw = await this.complete({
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
    } catch (error) {
      if (error instanceof AiCompletionError) return null;
      throw error;
    }
    if (raw === null) return null;
    return this.parse(raw, text);
  }

  /**
   * Grounding for the customer-facing support assistant: who Tekrem is and what it does, so the bot
   * answers in-scope questions well and steers everything else toward raising a ticket. Kept short
   * and factual; the bot is told never to invent specifics (prices, dates, account data).
   */
  private static readonly SUPPORT_KB = [
    'Tekrem Innovation Solutions is a Zambian IT & creative-services company.',
    'Services: custom software & web/mobile development; ERP and business systems; branding and',
    'graphic design; printing and large-format production; IT support, hosting and maintenance;',
    'digital marketing. Clients range from small businesses to larger organisations.',
    'Support channels: this assistant, the customer portal, email, and phone during business hours',
    '(Mon–Fri). Tickets are triaged by priority with an SLA (urgent ~4h, high ~8h, medium ~24h,',
    'low ~72h). Customers can track a request by its reference (e.g. TKT-2026-000123).',
  ].join(' ');

  /**
   * Customer-facing support assistant. Answers questions about Tekrem's services and guides the
   * customer, and when it cannot resolve the issue it encourages raising a ticket. Takes the full
   * conversation so it can hold context across turns. Throws AiCompletionError on a provider error
   * (the controller decides whether to degrade gracefully); returns null only when AI is disabled.
   */
  async supportChat(
    messages: AiChatMessage[],
    context?: { customerName?: string | null },
  ): Promise<string | null> {
    const who = context?.customerName
      ? ` You are speaking with ${context.customerName}.`
      : '';
    return this.chat({
      maxTokens: 700,
      system:
        "You are Tekrem's friendly, concise support assistant." +
        who +
        ' Help the customer directly when you can, in plain language and a warm, professional ' +
        'tone. Keep replies short (a few sentences; use a short list only when it genuinely helps). ' +
        'Only use the facts below — never invent prices, dates, timelines, account details or ' +
        'ticket statuses. When the question is outside what you can resolve, when the customer ' +
        'wants a human, or when it needs account-specific action, encourage them to raise a ' +
        'ticket (tell them to tap "Raise a ticket" in this window) so the team can follow up, and ' +
        "briefly say what detail to include. Do not make promises on the team's behalf.\n\n" +
        `=== About Tekrem ===\n${AiService.SUPPORT_KB}`,
      messages,
    });
  }

  /**
   * Staff agent-assist: summarise a ticket and draft a reply the agent can edit, plus a recommended
   * priority and category. Returns null when AI is disabled; throws AiCompletionError on a provider
   * error so the controller can surface the real reason.
   */
  async assistTicket(input: {
    subject: string;
    description?: string | null;
    category?: string | null;
    priority?: string | null;
  }): Promise<TicketAssist | null> {
    const facts = [
      `Subject: ${input.subject}`,
      input.category ? `Current category: ${input.category}` : null,
      input.priority ? `Current priority: ${input.priority}` : null,
      input.description ? `Customer message:\n${input.description}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    const raw = await this.complete({
      maxTokens: 900,
      system:
        'You assist a support agent at Tekrem, a Zambian IT & creative-services company. Given a ' +
        'support ticket, reply with ONLY a JSON object, no prose or code fences, shaped as ' +
        '{"summary": string (one short paragraph of what the customer needs), "suggestedReply": ' +
        'string (a warm, professional reply the agent can send as-is or edit; greet, acknowledge, ' +
        'give the next step; no invented facts, prices or dates — use a [placeholder] where a ' +
        'detail is unknown), "priority": "low"|"medium"|"high"|"urgent", "category": string (a ' +
        'short lowercase slug, e.g. billing, technical, service_request, general)}.',
      user: facts,
    });
    if (raw === null) return null;
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      const data = JSON.parse(match[0]) as Record<string, unknown>;
      const str = (v: unknown, max: number): string =>
        typeof v === 'string' ? v.trim().slice(0, max) : '';
      const priority = Object.values(PriorityLevel).includes(
        data.priority as PriorityLevel,
      )
        ? (data.priority as PriorityLevel)
        : (input.priority as PriorityLevel) || PriorityLevel.MEDIUM;
      const summary = str(data.summary, 2000);
      const suggestedReply = str(data.suggestedReply, 5000);
      if (!summary && !suggestedReply) return null;
      return {
        summary,
        suggestedReply,
        priority,
        category:
          str(data.category, 60)
            .toLowerCase()
            .replace(/[^a-z0-9_-]+/g, '_')
            .replace(/^_+|_+$/g, '') ||
          input.category ||
          'general',
      };
    } catch {
      return null;
    }
  }

  /**
   * Generate a starter documentation set for a project: a set of technical pages and a set of
   * user-manual pages, each as Markdown. Returns null when AI is not configured.
   *
   * Generation is done per-section rather than in one large request: a small "outline" call picks
   * the page titles, then each page is generated in its own small, bounded call. This keeps every
   * request well under provider size/rate limits (so small free tiers don't 413) and lets a page
   * that the model couldn't produce be skipped without losing the rest. A provider error surfaces
   * as an AiCompletionError so the controller can report the real reason.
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

    // Keep the per-page repo grounding modest so each request stays small enough for tight tiers.
    const MAX_REPO_CONTEXT = 8000;
    const repoContext =
      ctx.repoContext && ctx.repoContext.length > MAX_REPO_CONTEXT
        ? `${ctx.repoContext.slice(0, MAX_REPO_CONTEXT)}\n…(truncated)`
        : ctx.repoContext ?? null;

    // 1) Outline — a tiny request that returns just the page titles for each section.
    const outline = await this.outlineDocs(facts);
    if (outline === null) return null; // AI not configured

    // 2) Generate each page in its own bounded request. Technical pages get repo grounding.
    const technical = await this.generatePages(
      'technical',
      outline.technical,
      facts,
      repoContext,
    );
    const user = await this.generatePages('user', outline.user, facts, null);

    if (technical.length === 0 && user.length === 0) return null;
    return { technical, user };
  }

  /** Ask the model only for the page titles of each section. Small request and response. */
  private async outlineDocs(
    facts: string,
  ): Promise<{ technical: string[]; user: string[] } | null> {
    const raw = await this.complete({
      maxTokens: 500,
      system:
        'You are a senior technical writer at Tekrem, a Zambian IT & creative-services company. ' +
        'Plan a starter documentation set for the given project. Return ONLY a JSON object, no ' +
        'prose or code fences, shaped as {"technical": string[], "user": string[]} where each ' +
        'array holds PAGE TITLES ONLY (no content). "technical": 3-6 engineer pages (e.g. ' +
        'Overview, Architecture, Setup & Deployment, API / Data model, Testing). "user": 2-4 ' +
        'plain-language end-user manual pages (e.g. Getting Started, Everyday Tasks, ' +
        'Troubleshooting & FAQ). Titles should suit this specific project.',
      user: `Project facts:\n${facts}`,
    });
    if (raw === null) return null;
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return { technical: [], user: [] };
    try {
      const data = JSON.parse(match[0]) as Record<string, unknown>;
      const titles = (arr: unknown, max: number): string[] =>
        (Array.isArray(arr) ? arr : [])
          .filter((t): t is string => typeof t === 'string' && t.trim() !== '')
          .map((t) => t.trim().slice(0, 120))
          .slice(0, max);
      return {
        technical: titles(data.technical, 6),
        user: titles(data.user, 4),
      };
    } catch {
      return { technical: [], user: [] };
    }
  }

  /** Generate each page sequentially; skip a page the model fails to produce, keep the rest. */
  private async generatePages(
    kind: 'technical' | 'user',
    titles: string[],
    facts: string,
    repoContext: string | null,
  ): Promise<DocPage[]> {
    const pages: DocPage[] = [];
    const siblings = titles.join(', ');
    for (const title of titles) {
      const content = await this.generatePage(
        kind,
        title,
        facts,
        repoContext,
        siblings,
      );
      if (content) pages.push({ title, content });
    }
    return pages;
  }

  /** Generate a single documentation page as Markdown. Returns null if the model returns nothing. */
  private async generatePage(
    kind: 'technical' | 'user',
    title: string,
    facts: string,
    repoContext: string | null,
    siblings: string,
  ): Promise<string | null> {
    const audience =
      kind === 'technical'
        ? 'engineers (be concrete: real paths, scripts, dependencies, stack)'
        : 'end users, in plain, friendly, non-technical language';
    const grounding =
      kind === 'technical' && repoContext
        ? `\n\n=== Repository context (ground this page in it) ===\n${repoContext}`
        : '';

    const raw = await this.complete({
      maxTokens: 2000,
      timeoutMs: AI_TIMEOUTS.documentation,
      system:
        'You are a senior technical writer at Tekrem, a Zambian IT & creative-services company. ' +
        `Write ONE documentation page for ${audience}. Return ONLY the page body as ` +
        'GitHub-flavored Markdown (headings, lists, tables, code blocks where helpful) — no JSON ' +
        'and no surrounding code fence. Start with a level-2 heading for the page. Be specific; ' +
        'where a detail is unknown, add a clearly marked TODO placeholder rather than inventing it. ' +
        'Keep the page focused and do not duplicate the other pages in the set.',
      user:
        `Project facts:\n${facts}\n\n` +
        `Write the page titled: "${title}".\n` +
        `Other pages in this set (do not duplicate): ${siblings}.${grounding}`,
    });
    const content = raw?.trim();
    return content ? content.slice(0, 20000) : null;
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
    mistral: 'mistral-small-latest',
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
    /** Request timeout (ms); defaults to AI_TIMEOUTS.default, overridable via `ai.timeoutMs`. */
    timeoutMs?: number;
  }): Promise<string | null> {
    return this.chat({
      system: opts.system,
      messages: [{ role: 'user', content: opts.user }],
      maxTokens: opts.maxTokens,
      timeoutMs: opts.timeoutMs,
    });
  }

  /**
   * Provider-agnostic chat completion over a full message history. Shared by {@link complete} (a
   * single user turn) and the conversational assistants. Same provider routing, ASCII-key guard,
   * timeouts and error surfacing as before.
   */
  private async chat(opts: {
    system: string;
    messages: AiChatMessage[];
    maxTokens: number;
    /** Request timeout (ms); defaults to AI_TIMEOUTS.default, overridable via `ai.timeoutMs`. */
    timeoutMs?: number;
  }): Promise<string | null> {
    const apiKey = (await this.settings.resolve('ai.apiKey'))?.trim();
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

    // Guard: API keys must be printable ASCII. A non-ASCII character (e.g. from a mangled paste,
    // or a value decrypted with a since-changed encryption key) would otherwise crash HTTP header
    // construction with a cryptic "Cannot convert argument to a ByteString" error.
    if (!/^[\x20-\x7e]+$/.test(apiKey)) {
      throw new AiCompletionError(
        provider,
        0,
        'the configured API key contains invalid (non-ASCII) characters — clear the AI API key and re-enter it',
      );
    }

    // Per-call timeout: the caller's value, an admin override, else the default. Kept bounded so a
    // real network block still surfaces a descriptive error rather than hanging forever.
    const override = Number(await this.settings.resolve('ai.timeoutMs'));
    const timeoutMs =
      opts.timeoutMs ??
      (Number.isFinite(override) && override > 0
        ? override
        : AI_TIMEOUTS.default);

    try {
      if (provider === 'anthropic') {
        const client = new Anthropic({ apiKey });
        const response = await client.messages.create({
          model,
          max_tokens: opts.maxTokens,
          system: opts.system,
          messages: opts.messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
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
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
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
              ...opts.messages,
            ],
          }),
          signal: controller.signal,
        });
        if (!res.ok) {
          const detail = await res.text().catch(() => '');
          this.logger.warn(
            `AI provider ${provider} returned ${res.status}: ${detail.slice(
              0,
              300,
            )}`,
          );
          throw new AiCompletionError(
            provider,
            res.status,
            summariseProviderError(detail),
          );
        }
        const data = (await res.json()) as {
          choices?: { message?: { content?: string } }[];
        };
        return data.choices?.[0]?.message?.content ?? '';
      } finally {
        clearTimeout(timeout);
      }
    } catch (error) {
      if (error instanceof AiCompletionError) throw error;
      this.logger.warn(`AI completion failed (${provider}): ${String(error)}`);
      const detail =
        error instanceof Error && error.name === 'AbortError'
          ? `request timed out after ${Math.round(
              timeoutMs / 1000,
            )}s (the provider endpoint did not respond — check network reachability from the server)`
          : String(error);
      throw new AiCompletionError(provider, 0, detail);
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
