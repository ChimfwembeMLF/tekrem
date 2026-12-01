import { SnakeNamingStrategy } from '../snake-naming.strategy';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { readFileSync } from 'fs';
import * as path from 'path';
import type { TlsOptions } from 'tls';
import type { EnvironmentVariables } from '../config/env.validation';
import { ENTITIES_GLOB, MIGRATIONS_GLOB } from './paths';

export function typeOrmConfigFactory(
  configService: ConfigService,
): TypeOrmModuleOptions {
  return {
    type: configService.getOrThrow<EnvironmentVariables['DB_TYPE']>('DB_TYPE'),
    host: configService.getOrThrow<string>('DB_HOST'),
    port: configService.getOrThrow<number>('DB_PORT'),
    username: configService.getOrThrow<string>('DB_USERNAME'),
    password: configService.getOrThrow<string>('DB_PASSWORD'),
    database: configService.getOrThrow<string>('DB_DATABASE'),
    entities: [ENTITIES_GLOB],
    synchronize: configService.get<boolean>('DB_SYNCHRONIZE', false),
    migrations: [MIGRATIONS_GLOB],
    migrationsTableName: 'migrations',
    migrationsRun: false,
    cache: false,
    namingStrategy: new SnakeNamingStrategy(),
    ssl: resolveSsl(configService),
  };
}

/**
 * TLS for the database connection, controlled by DB_SSL (default off) so an internal
 * Docker/Dokploy Postgres works without certificates. When DB_SSL is on and a CA cert is
 * configured (CERTIFICATE_PATH + CERTIFICATE_NAME) it is pinned; otherwise TLS is used
 * without CA verification (for managed providers that terminate TLS with their own chain).
 */
function resolveSsl(
  configService: ConfigService,
): boolean | TlsOptions {
  if (!configService.get<boolean>('DB_SSL', false)) {
    return false;
  }

  const certPath = configService.get<string>('CERTIFICATE_PATH');
  const certName = configService.get<string>('CERTIFICATE_NAME');
  if (certPath && certName) {
    return { ca: readFileSync(path.join(process.cwd(), certPath, certName)) };
  }

  return { rejectUnauthorized: false };
}
