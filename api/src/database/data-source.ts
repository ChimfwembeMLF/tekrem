import 'reflect-metadata';
import { config } from 'dotenv';
import { join } from 'path';
import { DataSource } from 'typeorm';

import { SnakeNamingStrategy } from '../snake-naming.strategy';
import { ENTITIES_GLOB, MIGRATIONS_GLOB } from './paths';

/**
 * DataSource for the TypeORM CLI (migration:generate / run / revert) and the e2e harness.
 * Loads env files in the same order as ConfigModule: `.env.<NODE_ENV>` first, then `.env`.
 * The running app uses `typeOrmConfigFactory` in ./ormconfig.ts instead.
 */
const nodeEnv = process.env.NODE_ENV ?? 'development';
config({ path: join(process.cwd(), `.env.${nodeEnv}`), quiet: true });
config({ path: join(process.cwd(), '.env'), quiet: true });

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name} for the TypeORM CLI`);
  }
  return value;
}

export default new DataSource({
  type: 'postgres',
  host: required('DB_HOST'),
  port: Number(process.env.DB_PORT ?? 5432),
  username: required('DB_USERNAME'),
  password: required('DB_PASSWORD'),
  database: required('DB_DATABASE'),
  namingStrategy: new SnakeNamingStrategy(),
  entities: [ENTITIES_GLOB],
  migrations: [MIGRATIONS_GLOB],
  migrationsTableName: 'migrations',
  synchronize: false,
});
