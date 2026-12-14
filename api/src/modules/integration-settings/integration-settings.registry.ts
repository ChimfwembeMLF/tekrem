export type IntegrationGroup =
  | 'sms'
  | 'email'
  | 'ai'
  | 'google'
  | 'payments'
  | 'github';

export interface SettingDef {
  /** Stable storage key, e.g. `sms.apiKey`. */
  key: string;
  group: IntegrationGroup;
  label: string;
  /** Encrypted at rest and never returned to the client. */
  secret?: boolean;
  /** Environment variable used as the fallback when no DB value is set. */
  env?: string;
  /** UI hint for the input type. */
  kind?: 'text' | 'password' | 'number' | 'url' | 'select';
  placeholder?: string;
  /** Allowed values when `kind` is `select`. */
  options?: string[];
}

/**
 * The single source of truth for which integration settings exist, which are secret, and which
 * env var each falls back to. The resolver, admin API and client form are all driven from this.
 */
export const INTEGRATION_SETTINGS: SettingDef[] = [
  // --- SMS (Trinolux) ---
  {
    key: 'sms.apiKey',
    group: 'sms',
    label: 'API key',
    secret: true,
    env: 'TRINOLUX_API_KEY',
    kind: 'password',
  },
  {
    key: 'sms.senderId',
    group: 'sms',
    label: 'Sender ID',
    env: 'TRINOLUX_SENDER_ID',
    placeholder: 'Trinolux',
  },
  {
    key: 'sms.baseUrl',
    group: 'sms',
    label: 'Base URL',
    env: 'TRINOLUX_BASE_URL',
    kind: 'url',
    placeholder: 'https://sms-api.trinolux.com/v1',
  },

  // --- Email (Resend preferred, SMTP fallback) ---
  {
    key: 'email.resendApiKey',
    group: 'email',
    label: 'Resend API key',
    secret: true,
    env: 'RESEND_API_KEY',
    kind: 'password',
  },
  {
    key: 'email.from',
    group: 'email',
    label: 'From address',
    env: 'MAIL_FROM',
    placeholder: 'Tekrem <noreply@example.com>',
  },
  {
    key: 'email.logoUrl',
    group: 'email',
    label: 'Logo URL',
    env: 'MAIL_LOGO_URL',
    kind: 'url',
  },
  {
    key: 'email.smtpHost',
    group: 'email',
    label: 'SMTP host',
    env: 'MAIL_HOST',
  },
  {
    key: 'email.smtpPort',
    group: 'email',
    label: 'SMTP port',
    env: 'MAIL_PORT',
    kind: 'number',
    placeholder: '587',
  },
  {
    key: 'email.smtpUser',
    group: 'email',
    label: 'SMTP username',
    env: 'MAIL_USERNAME',
  },
  {
    key: 'email.smtpPass',
    group: 'email',
    label: 'SMTP password',
    secret: true,
    env: 'MAIL_PASSWORD',
    kind: 'password',
  },

  // --- AI (Anthropic, or any OpenAI-compatible provider) ---
  {
    key: 'ai.provider',
    group: 'ai',
    label: 'Provider',
    env: 'AI_PROVIDER',
    kind: 'select',
    placeholder: 'anthropic',
    options: [
      'anthropic',
      'openai',
      'deepseek',
      'gemini',
      'groq',
      'mistral',
      'xai',
    ],
  },
  {
    key: 'ai.apiKey',
    group: 'ai',
    label: 'API key',
    secret: true,
    env: 'ANTHROPIC_API_KEY',
    kind: 'password',
  },
  {
    key: 'ai.model',
    group: 'ai',
    label: 'Model',
    env: 'AI_MODEL',
    placeholder: 'e.g. claude-opus-5-5, gpt-4o, deepseek-chat, gemini-2.0-flash',
  },
  {
    key: 'ai.baseUrl',
    group: 'ai',
    label: 'API base URL (optional override)',
    env: 'AI_BASE_URL',
    kind: 'url',
    placeholder: 'auto per provider — set only for a custom gateway',
  },

  // --- Google sign-in ---
  {
    key: 'google.clientId',
    group: 'google',
    label: 'Client ID',
    env: 'GOOGLE_CLIENT_ID',
  },

  // --- Mobile money (Relay) ---
  {
    key: 'payments.relayBaseUrl',
    group: 'payments',
    label: 'Relay base URL',
    env: 'RELAY_BASE_URL',
    kind: 'url',
    placeholder: 'https://relay.example.com',
  },
  {
    key: 'payments.apiKey',
    group: 'payments',
    label: 'Relay API key',
    secret: true,
    env: 'RELAY_API_KEY',
    kind: 'password',
    placeholder: 'sk_live_…',
  },
  {
    key: 'payments.systemId',
    group: 'payments',
    label: 'Relay system ID',
    env: 'RELAY_SYSTEM_ID',
  },
  {
    key: 'payments.webhookSecret',
    group: 'payments',
    label: 'Webhook signing secret',
    secret: true,
    env: 'RELAY_WEBHOOK_SECRET',
    kind: 'password',
  },
  {
    key: 'payments.country',
    group: 'payments',
    label: 'Country code',
    env: 'RELAY_COUNTRY',
    placeholder: 'ZM',
  },

  // --- GitHub (repo context & documentation) ---
  {
    key: 'github.token',
    group: 'github',
    label: 'Personal access token',
    secret: true,
    env: 'GITHUB_TOKEN',
    kind: 'password',
    placeholder: 'ghp_… or github_pat_…',
  },
  {
    key: 'github.apiBaseUrl',
    group: 'github',
    label: 'API base URL',
    env: 'GITHUB_API_BASE_URL',
    kind: 'url',
    placeholder: 'https://api.github.com',
  },
];

export const SETTING_BY_KEY = new Map(
  INTEGRATION_SETTINGS.map((s) => [s.key, s]),
);
