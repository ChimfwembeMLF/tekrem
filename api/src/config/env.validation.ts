import { plainToInstance, Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  Min,
  validateSync,
} from 'class-validator';

enum Environment {
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

const toBoolean = ({ value }: { value: unknown }) =>
  value === 'true' ? true : value === 'false' ? false : value;

const toList = ({ value }: { value: unknown }) =>
  typeof value === 'string'
    ? value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    : value;

export class EnvironmentVariables {
  @IsEnum(Environment)
  NODE_ENV: Environment = Environment.Development;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT = 3000;

  @IsString()
  APP_VERSION = '1.0';

  @IsIn(['postgres'])
  DB_TYPE = 'postgres' as const;

  @IsString()
  @IsNotEmpty()
  DB_HOST: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  DB_PORT = 5432;

  @IsString()
  @IsNotEmpty()
  DB_USERNAME: string;

  @IsString()
  @IsNotEmpty()
  DB_PASSWORD: string;

  @IsString()
  @IsNotEmpty()
  DB_DATABASE: string;

  @Transform(toBoolean)
  @IsBoolean()
  DB_SYNCHRONIZE = false;

  /** Connect to the database over TLS. Off by default (internal Docker/Dokploy Postgres). */
  @Transform(toBoolean)
  @IsBoolean()
  DB_SSL = false;

  @IsOptional()
  @IsString()
  DB_ENV?: string;

  @IsString()
  @IsNotEmpty()
  JWT_SECRET: string;

  /** Key used to encrypt integration secrets stored in the DB; derived from JWT_SECRET if unset. */
  @IsOptional()
  @IsString()
  SETTINGS_ENCRYPTION_KEY?: string;

  /** Access-token lifetime in seconds (research R3). */
  @Type(() => Number)
  @IsInt()
  @Min(60)
  JWT_EXPIRES_IN = 900;

  /** Refresh-token (session) lifetime in days (research R3). */
  @Type(() => Number)
  @IsInt()
  @Min(1)
  REFRESH_TTL_DAYS = 30;

  /** Browser origins allowed to call the API with credentials. */
  @Transform(toList)
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @IsNotEmpty()
  CORS_ORIGINS: string[];

  /** Public URL of the web client; used to build links in emails. */
  @IsUrl({ require_tld: false })
  APP_URL: string;

  /** Preferred transactional email provider; when set, email is sent via Resend. */
  @IsOptional()
  @IsString()
  RESEND_API_KEY?: string;

  /** SMTP fallback (used only when RESEND_API_KEY is unset). */
  @IsOptional()
  @IsString()
  MAIL_HOST?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  MAIL_PORT = 587;

  @IsOptional()
  @IsString()
  MAIL_USERNAME?: string;

  @IsOptional()
  @IsString()
  MAIL_PASSWORD?: string;

  @IsString()
  @IsNotEmpty()
  MAIL_FROM: string;

  /** Absolute https URL of the logo shown in branded emails; a text wordmark is used if unset. */
  @IsOptional()
  @IsString()
  MAIL_LOGO_URL?: string;

  /** Trinolux SMS gateway. When unset, SMS sends are logged instead of delivered. */
  @IsOptional()
  @IsString()
  TRINOLUX_API_KEY?: string;

  /** Approved Trinolux Sender ID (case-sensitive). Defaults to the shared "Trinolux" test id. */
  @IsOptional()
  @IsString()
  TRINOLUX_SENDER_ID?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  TRINOLUX_BASE_URL?: string;

  /** Enables AI story drafting when set (contracts/ai-drafting.md). */
  @IsOptional()
  @IsString()
  ANTHROPIC_API_KEY?: string;

  @IsString()
  @IsNotEmpty()
  AI_MODEL = 'claude-opus-5-5';

  /** AI provider: 'anthropic' (default) or an OpenAI-compatible provider. */
  @IsOptional()
  @IsString()
  AI_PROVIDER?: string;

  /** Optional base URL override for OpenAI-compatible providers / custom gateways. */
  @IsOptional()
  @IsUrl({ require_tld: false })
  AI_BASE_URL?: string;

  /** Google Identity Services client ID; ID tokens must be issued for it. */
  @IsString()
  @IsNotEmpty()
  GOOGLE_CLIENT_ID: string;

  /** Relay mobile-money gateway base URL. When unset, mobile-money collection is disabled. */
  @IsOptional()
  @IsUrl({ require_tld: false })
  RELAY_BASE_URL?: string;

  @IsOptional()
  @IsString()
  RELAY_API_KEY?: string;

  @IsOptional()
  @IsString()
  RELAY_SYSTEM_ID?: string;

  /** HMAC-SHA256 secret used to verify Relay webhook signatures. */
  @IsOptional()
  @IsString()
  RELAY_WEBHOOK_SECRET?: string;

  /** ISO country code for Relay invoices (mobile money). Defaults to ZM. */
  @IsOptional()
  @IsString()
  RELAY_COUNTRY?: string;

  /** GitHub personal access token (repo context & documentation import). */
  @IsOptional()
  @IsString()
  GITHUB_TOKEN?: string;

  /** GitHub API base URL (override for GitHub Enterprise). Defaults to api.github.com. */
  @IsOptional()
  @IsString()
  GITHUB_API_BASE_URL?: string;

  /** CA certificate directory and file, used only when DB_SSL is on and a cert is pinned. */
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  CERTIFICATE_PATH?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  CERTIFICATE_NAME?: string;

  @IsOptional()
  @IsString()
  AWS_S3_BUCKET_NAME?: string;

  @IsOptional()
  @IsString()
  AWS_S3_BUCKET_NAME_REGION?: string;

  @IsString()
  REDIS_HOST = 'localhost';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  REDIS_PORT = 6379;
}

export function validate(config: Record<string, unknown>) {
  const validated = plainToInstance(EnvironmentVariables, config, {
    exposeDefaultValues: true,
  });
  const errors = validateSync(validated, { skipMissingProperties: false });

  if (errors.length > 0) {
    const names = errors.map((e) => e.property).join(', ');
    const details = errors
      .map(
        (e) =>
          `${e.property}: ${Object.values(e.constraints ?? {}).join('; ')}`,
      )
      .join('\n');
    throw new Error(
      `Invalid environment configuration (${names}):\n${details}`,
    );
  }

  return validated;
}
