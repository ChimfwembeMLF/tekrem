import { SnakeNamingStrategy } from '../snake-naming.strategy';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { readFileSync } from 'fs';
import * as path from 'path';
import type { EnvironmentVariables } from '../config/env.validation';
import { ENTITIES_GLOB, MIGRATIONS_GLOB } from './paths';

export function typeOrmConfigFactory(
  configService: ConfigService,
): TypeOrmModuleOptions {
  const isProduction = process.env.NODE_ENV === 'production';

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
    ssl: isProduction
      ? {
          ca: readFileSync(
            path.join(
              process.cwd(),
              configService.getOrThrow<string>('CERTIFICATE_PATH'),
              configService.getOrThrow<string>('CERTIFICATE_NAME'),
            ),
          ),
        }
      : false,
  };
}
