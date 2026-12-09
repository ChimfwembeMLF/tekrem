import { randomUUID } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { IntegrationSettingsService } from '../integration-settings/integration-settings.service';

/** Trinolux caps a single request's message at 160 characters. */
export const SMS_MAX_LENGTH = 160;

export type SmsMessageType = 'SMS' | 'OTP';

export interface SmsSendOptions {
  /** Defaults to `SMS`. `OTP` routes via Trinolux's critical priority queue. */
  messageType?: SmsMessageType;
  /** Reuse across retries of the same business event for safe idempotency. */
  idempotencyKey?: string;
  /** Bulk only: let the gateway collapse duplicate recipients. */
  deduplicate?: boolean;
  /** Future ISO-8601 timestamp; routes the send through `/sms/schedule`. */
  scheduleAt?: string;
}

/** Normalised outcome of a send. Never thrown — callers branch on `ok`. */
export interface SmsResult {
  ok: boolean;
  /** HTTP status from the gateway (0 when the request never completed). */
  status: number;
  /** Trinolux message ids for accepted recipients. */
  messageIds: number[];
  sent: number;
  failed: number;
  duplicates: number;
  /** Human-readable reason when `ok` is false, or a partial-acceptance note. */
  message?: string;
}

interface TrinoluxEnvelope {
  success?: boolean;
  message?: string;
  data?: {
    status?: string;
    sent?: number;
    failed?: number;
    duplicates?: number;
    message_ids?: number[];
    retry_after_seconds?: number;
  } | null;
}

/**
 * SMS delivery via the Trinolux gateway (https://sms-api.trinolux.com/v1).
 *
 * Mirrors {@link MailService}: the provider is selected from env (`TRINOLUX_API_KEY`), failures
 * are swallowed and logged rather than thrown (so a down gateway can't break a business flow or
 * be used to probe which numbers exist), and when no key is configured every send is simply
 * logged so local development is never blocked. Callers that need the outcome (e.g. an admin
 * triggering a manual send) read the returned {@link SmsResult}.
 */
@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  /** How long to wait for the gateway before giving up (ms). */
  private readonly timeoutMs = 15_000;

  constructor(private readonly settings: IntegrationSettingsService) {}

  /** Current gateway config, resolved DB-first with env fallback (see IntegrationSettingsService). */
  private async resolveConfig(): Promise<{
    apiKey?: string;
    senderId: string;
    baseUrl: string;
  }> {
    const [apiKey, senderId, baseUrl] = await Promise.all([
      this.settings.resolve('sms.apiKey'),
      this.settings.resolve('sms.senderId'),
      this.settings.resolve('sms.baseUrl'),
    ]);
    return {
      apiKey: apiKey || undefined,
      // "Trinolux" is the shared testing identity until the approved "Tekrem" id is registered.
      senderId: senderId || 'Trinolux',
      baseUrl: (baseUrl || 'https://sms-api.trinolux.com/v1').replace(
        /\/+$/,
        '',
      ),
    };
  }

  /** True when a gateway key is configured (DB or env); false falls back to logging. */
  async isEnabled(): Promise<boolean> {
    return !!(await this.settings.resolve('sms.apiKey'));
  }

  /** Send one message to one or more recipients (`/sms/send`). */
  async send(
    to: string | readonly string[],
    message: string,
    options: SmsSendOptions = {},
  ): Promise<SmsResult> {
    const recipients = this.normalizeRecipients(to);
    if (recipients.length === 0) {
      return this.empty('No valid recipients');
    }
    const endpoint = options.scheduleAt ? '/sms/schedule' : '/sms/send';
    return this.dispatch(endpoint, recipients, message, options);
  }

  /** Send a time-sensitive verification code via the OTP priority queue. */
  async sendOtp(
    to: string,
    message: string,
    options: Omit<SmsSendOptions, 'messageType' | 'deduplicate'> = {},
  ): Promise<SmsResult> {
    return this.send(to, message, { ...options, messageType: 'OTP' });
  }

  /** Queue a larger recipient list (`/sms/bulk`), with optional de-duplication. */
  async sendBulk(
    to: readonly string[],
    message: string,
    options: SmsSendOptions = {},
  ): Promise<SmsResult> {
    const recipients = this.normalizeRecipients(to);
    if (recipients.length === 0) {
      return this.empty('No valid recipients');
    }
    return this.dispatch('/sms/bulk', recipients, message, {
      deduplicate: true,
      ...options,
    });
  }

  // --------------------------------------------------------------- internals

  private async dispatch(
    endpoint: string,
    recipients: string[],
    rawMessage: string,
    options: SmsSendOptions,
  ): Promise<SmsResult> {
    const message = this.clampMessage(rawMessage);
    if (!message) {
      return this.empty('Empty message');
    }

    const { apiKey, senderId, baseUrl } = await this.resolveConfig();

    const body: Record<string, unknown> = {
      sender_id: senderId,
      to: recipients,
      message,
      message_type: options.messageType ?? 'SMS',
    };
    if (endpoint === '/sms/bulk' && options.deduplicate) {
      body.deduplicate = true;
    }
    if (endpoint === '/sms/schedule' && options.scheduleAt) {
      body.schedule_at = options.scheduleAt;
    }

    // One idempotency key per logical business event; reused across our retries so a timed-out
    // request that actually succeeded is not re-sent.
    const idempotencyKey = options.idempotencyKey ?? randomUUID();

    if (!apiKey) {
      this.logger.warn(
        `No SMS provider configured; "${message}" to ${recipients.join(
          ', ',
        )} was not sent.`,
      );
      return this.empty('SMS provider not configured');
    }

    // Retry only on rate-limit / transient server errors, with the same idempotency key.
    const maxAttempts = 3;
    let lastResult: SmsResult = this.empty('Request did not complete');
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      lastResult = await this.postOnce(
        baseUrl,
        apiKey,
        endpoint,
        body,
        idempotencyKey,
      );
      const retryable = lastResult.status === 429 || lastResult.status >= 500;
      if (!retryable || attempt === maxAttempts) {
        break;
      }
      const backoffMs = Math.min(1000 * 2 ** (attempt - 1), 4000);
      await delay(backoffMs);
    }

    if (!lastResult.ok) {
      this.logger.error(
        `SMS to ${recipients.length} recipient(s) failed (HTTP ${lastResult.status}): ${lastResult.message}`,
      );
    } else if (lastResult.failed > 0) {
      this.logger.warn(
        `SMS partially accepted: ${lastResult.sent} sent, ${lastResult.failed} failed.`,
      );
    }
    return lastResult;
  }

  private async postOnce(
    baseUrl: string,
    apiKey: string,
    endpoint: string,
    body: Record<string, unknown>,
    idempotencyKey: string,
  ): Promise<SmsResult> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await fetch(`${baseUrl}${endpoint}`, {
        method: 'POST',
        headers: {
          'X-API-KEY': apiKey,
          'Idempotency-Key': idempotencyKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      const envelope = (await res
        .json()
        .catch(() => null)) as TrinoluxEnvelope | null;
      const data = envelope?.data ?? undefined;
      // Trust HTTP status + `success`, never the message text (per Trinolux guidance).
      const ok = res.ok && envelope?.success === true;
      return {
        ok,
        status: res.status,
        messageIds: data?.message_ids ?? [],
        sent: data?.sent ?? (ok ? 1 : 0),
        failed: data?.failed ?? (ok ? 0 : 1),
        duplicates: data?.duplicates ?? 0,
        message: envelope?.message,
      };
    } catch (error) {
      // Network error / timeout — treat as retryable (status 0 → not 429/5xx, so caller logic
      // below handles it as a generic failure; we surface it as 503-like).
      return {
        ok: false,
        status: 503,
        messageIds: [],
        sent: 0,
        failed: 1,
        duplicates: 0,
        message: error instanceof Error ? error.message : 'SMS request failed',
      };
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Coerce a phone number to Trinolux's country-code format (e.g. `260971234567`):
   * strips spaces/dashes/parens, drops a leading `+`, and expands a local Zambian `0XXXXXXXXX`
   * to `260XXXXXXXXX`. Returns null when nothing usable remains.
   */
  normalizePhone(raw: string | null | undefined): string | null {
    if (!raw) {
      return null;
    }
    let digits = raw.replace(/[\s()-]/g, '').replace(/^\+/, '');
    if (!/^\d+$/.test(digits)) {
      return null;
    }
    if (digits.startsWith('0')) {
      // Local format 0977123456 -> 260977123456
      digits = `260${digits.slice(1)}`;
    }
    // Reject anything implausibly short to be an international MSISDN.
    return digits.length >= 10 ? digits : null;
  }

  private normalizeRecipients(to: string | readonly string[]): string[] {
    const list = Array.isArray(to) ? to : [to as string];
    const normalized = list
      .map((n) => this.normalizePhone(n))
      .filter((n): n is string => !!n);
    return [...new Set(normalized)];
  }

  private clampMessage(message: string): string {
    const trimmed = (message ?? '').trim();
    if (trimmed.length <= SMS_MAX_LENGTH) {
      return trimmed;
    }
    this.logger.warn(
      `SMS message truncated from ${trimmed.length} to ${SMS_MAX_LENGTH} characters.`,
    );
    return trimmed.slice(0, SMS_MAX_LENGTH);
  }

  private empty(message: string): SmsResult {
    return {
      ok: false,
      status: 0,
      messageIds: [],
      sent: 0,
      failed: 0,
      duplicates: 0,
      message,
    };
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
