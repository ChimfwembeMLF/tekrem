import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import {
  decryptSecret,
  deriveSecretKey,
  encryptSecret,
} from '../../common/secret-crypto';
import { IntegrationSettingEntity } from './integration-setting.entity';
import {
  INTEGRATION_SETTINGS,
  SETTING_BY_KEY,
  type IntegrationGroup,
} from './integration-settings.registry';

/** One setting as shown to an admin — secret values are never included, only whether they're set. */
export interface SettingStatus {
  key: string;
  group: IntegrationGroup;
  label: string;
  secret: boolean;
  kind: string;
  placeholder?: string;
  /** Allowed values when `kind` is `select`. */
  options?: string[];
  /** Effective non-secret value (DB or env); null for secrets. */
  value: string | null;
  /** Whether a usable value is configured (DB or env). */
  set: boolean;
  /** Where the effective value comes from. */
  source: 'db' | 'env' | 'none';
}

/**
 * Resolves integration configuration DB-first, falling back to environment variables, so admins
 * can manage integrations in-app while env stays as the bootstrap/fallback. Secret values are
 * encrypted at rest and never leave the server. Values are cached in memory and the cache is
 * invalidated on every write.
 */
@Injectable()
export class IntegrationSettingsService {
  private readonly logger = new Logger(IntegrationSettingsService.name);
  private readonly key: Buffer;
  private cache: Map<string, string> | null = null;

  constructor(
    @InjectRepository(IntegrationSettingEntity)
    private readonly repo: Repository<IntegrationSettingEntity>,
    private readonly config: ConfigService,
  ) {
    // Prefer a dedicated key; otherwise derive one from JWT_SECRET so it works with no extra ops.
    const secret =
      this.config.get<string>('SETTINGS_ENCRYPTION_KEY') ||
      this.config.getOrThrow<string>('JWT_SECRET');
    this.key = deriveSecretKey(secret);
  }

  /** Decrypted DB values (secrets decrypted), loaded once and cached until a write invalidates it. */
  private async loadDbValues(): Promise<Map<string, string>> {
    if (this.cache) {
      return this.cache;
    }
    const rows = await this.repo.find();
    const map = new Map<string, string>();
    for (const row of rows) {
      const def = SETTING_BY_KEY.get(row.key);
      if (!def || row.value == null) {
        continue;
      }
      if (def.secret) {
        const plain = decryptSecret(row.value, this.key);
        if (plain == null) {
          this.logger.warn(
            `Could not decrypt "${row.key}" (encryption key changed?); ignoring the stored value.`,
          );
          continue;
        }
        map.set(row.key, plain);
      } else {
        map.set(row.key, row.value);
      }
    }
    this.cache = map;
    return map;
  }

  /** Resolve a single setting: DB value if set, else the env fallback, else undefined. */
  async resolve(key: string): Promise<string | undefined> {
    const db = (await this.loadDbValues()).get(key);
    if (db != null && db !== '') {
      return db;
    }
    const def = SETTING_BY_KEY.get(key);
    const env = def?.env ? this.config.get<string>(def.env) : undefined;
    return env && env !== '' ? env : undefined;
  }

  /** Admin view of every setting (never exposes secret values). */
  async listStatus(): Promise<SettingStatus[]> {
    const db = await this.loadDbValues();
    return INTEGRATION_SETTINGS.map((def) => {
      const dbVal = db.get(def.key);
      const envVal = def.env ? this.config.get<string>(def.env) : undefined;
      const effective =
        dbVal != null && dbVal !== ''
          ? dbVal
          : envVal && envVal !== ''
          ? envVal
          : undefined;
      const source: SettingStatus['source'] =
        dbVal != null && dbVal !== ''
          ? 'db'
          : envVal && envVal !== ''
          ? 'env'
          : 'none';
      return {
        key: def.key,
        group: def.group,
        label: def.label,
        secret: !!def.secret,
        kind: def.kind ?? 'text',
        placeholder: def.placeholder,
        options: def.options,
        value: def.secret ? null : effective ?? null,
        set: effective != null,
        source,
      };
    });
  }

  /**
   * Apply an admin patch. Per key:
   * - `null` → clear the DB override (revert to the env fallback).
   * - `''` on a secret → keep the stored value unchanged (lets the form submit without re-typing).
   * - `''` on a non-secret → clear the override.
   * - any other string → set it (encrypted if the key is secret).
   * Unknown keys are ignored.
   */
  async update(
    patch: Record<string, string | null>,
    userId: string | null,
  ): Promise<void> {
    for (const [key, raw] of Object.entries(patch)) {
      const def = SETTING_BY_KEY.get(key);
      if (!def || (raw !== null && typeof raw !== 'string')) {
        continue;
      }
      if (raw === null || (!def.secret && raw === '')) {
        await this.repo.delete(key);
        continue;
      }
      if (def.secret && raw === '') {
        continue; // keep existing secret
      }
      const value = def.secret ? encryptSecret(raw, this.key) : raw;
      await this.repo.save({ key, value, updatedBy: userId });
    }
    this.cache = null;
  }
}
