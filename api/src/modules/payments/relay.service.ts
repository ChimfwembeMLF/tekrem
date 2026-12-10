import { createHmac, timingSafeEqual } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { IntegrationSettingsService } from '../integration-settings/integration-settings.service';

/** Resolved Relay connection config (DB-first, env fallback). */
export interface RelayConfig {
  baseUrl: string;
  apiKey: string;
  systemId: string;
  webhookSecret?: string;
  country: string;
}

/** A Relay invoice as returned by `POST /invoices` / `GET /invoices/{reference}`. */
export interface RelayInvoice {
  id: string;
  reference: string;
  qr_url: string;
  qr_code_png_base64?: string;
  status: string;
  amount: number;
  currency: string;
  system_id?: string;
}

/** Thrown when Relay returns a non-2xx response; callers surface the message to the user. */
export class RelayError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
    this.name = 'RelayError';
  }
}

/**
 * Thin client for the Relay merchant API (mobile-money gateway). Config resolves at call time via
 * {@link IntegrationSettingsService} (DB-first, env fallback) so it can be reconfigured in-app
 * without a restart. Amounts are in minor units (cents); the API key never leaves the server.
 */
@Injectable()
export class RelayService {
  private readonly logger = new Logger(RelayService.name);
  private readonly timeoutMs = 15_000;

  constructor(private readonly settings: IntegrationSettingsService) {}

  /** True only when base URL, API key and system id are all configured. */
  async isEnabled(): Promise<boolean> {
    const [baseUrl, apiKey, systemId] = await Promise.all([
      this.settings.resolve('payments.relayBaseUrl'),
      this.settings.resolve('payments.apiKey'),
      this.settings.resolve('payments.systemId'),
    ]);
    return !!(baseUrl && apiKey && systemId);
  }

  /** Resolve config; returns null when the integration isn't fully configured. */
  async resolveConfig(): Promise<RelayConfig | null> {
    const [baseUrl, apiKey, systemId, webhookSecret, country] =
      await Promise.all([
        this.settings.resolve('payments.relayBaseUrl'),
        this.settings.resolve('payments.apiKey'),
        this.settings.resolve('payments.systemId'),
        this.settings.resolve('payments.webhookSecret'),
        this.settings.resolve('payments.country'),
      ]);
    if (!baseUrl || !apiKey || !systemId) {
      return null;
    }
    return {
      baseUrl: baseUrl.replace(/\/+$/, ''),
      apiKey,
      systemId,
      webhookSecret: webhookSecret || undefined,
      country: country || 'ZM',
    };
  }

  /** Create a Relay invoice (collection) for the given minor-unit amount. */
  async createInvoice(input: {
    amountMinor: number;
    currency: string;
    description: string;
    expiresInHours?: number;
  }): Promise<RelayInvoice> {
    const config = await this.requireConfig();
    return this.request<RelayInvoice>(config, 'POST', '/invoices', {
      amount: input.amountMinor,
      currency: input.currency,
      country: config.country,
      description: input.description,
      expires_in_hours: input.expiresInHours ?? 72,
    });
  }

  /** Fetch a Relay invoice by its reference (e.g. to poll status). */
  async getInvoice(reference: string): Promise<RelayInvoice> {
    const config = await this.requireConfig();
    // Relay looks invoices up at /invoices/reference/{reference} (OpenAPI 0.3.0).
    return this.request<RelayInvoice>(
      config,
      'GET',
      `/invoices/reference/${encodeURIComponent(reference)}`,
    );
  }

  /** Our configured Relay system id, used to filter broadcast webhooks. */
  async systemId(): Promise<string | null> {
    return (await this.settings.resolve('payments.systemId')) ?? null;
  }

  /**
   * Verify a Relay webhook signature. `signatureHeader` is `sha256=<hex>`; the HMAC is computed
   * over the raw request body (not parsed JSON). Returns false when the secret is unconfigured so
   * unverifiable deliveries are rejected.
   */
  async verifyWebhookSignature(
    rawBody: Buffer,
    signatureHeader: string | undefined,
  ): Promise<boolean> {
    const secret = await this.settings.resolve('payments.webhookSecret');
    if (!secret || !signatureHeader) {
      return false;
    }
    const provided = signatureHeader.replace(/^sha256=/, '').trim();
    const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
    const a = Buffer.from(provided, 'hex');
    const b = Buffer.from(expected, 'hex');
    return a.length === b.length && timingSafeEqual(a, b);
  }

  // --------------------------------------------------------------- internals

  private async requireConfig(): Promise<RelayConfig> {
    const config = await this.resolveConfig();
    if (!config) {
      throw new RelayError(
        503,
        'not_configured',
        'Mobile money is not configured. Add Relay settings under Integrations.',
      );
    }
    return config;
  }

  private async request<T>(
    config: RelayConfig,
    method: 'GET' | 'POST',
    path: string,
    body?: Record<string, unknown>,
  ): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await fetch(`${config.baseUrl}${path}`, {
        method,
        headers: {
          'X-API-Key': config.apiKey,
          'Content-Type': 'application/json',
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
      const payload = (await res.json().catch(() => null)) as
        | (T & { error?: string; message?: string })
        | null;
      if (!res.ok) {
        const code =
          (payload && (payload as { error?: string }).error) || 'relay_error';
        const message =
          (payload && (payload as { message?: string }).message) ||
          `Relay request failed (HTTP ${res.status})`;
        throw new RelayError(res.status, code, message);
      }
      return payload as T;
    } catch (error) {
      if (error instanceof RelayError) {
        throw error;
      }
      this.logger.error(
        `Relay ${method} ${path} failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new RelayError(
        503,
        'relay_unreachable',
        'Could not reach the payment gateway. Please try again.',
      );
    } finally {
      clearTimeout(timer);
    }
  }
}
