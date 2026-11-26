import { join } from 'path';

/** Shared by the app (ormconfig.ts) and the TypeORM CLI (data-source.ts). */
export const MIGRATIONS_GLOB = join(__dirname, 'migrations', '*.{ts,js}');
export const ENTITIES_GLOB = join(__dirname, '..', '**', '*.entity.{ts,js}');
