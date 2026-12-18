import type { DataSource, EntityTarget, ObjectLiteral } from 'typeorm';

import { UserEntity } from '../../modules/user/entities/user.entity';
import { ClientEntity } from '../../modules/crm/entities/client.entity';
import { ProjectEntity } from '../../modules/projects/entities/project.entity';
import { SupplierEntity } from '../../modules/procurement/entities/supplier.entity';
import { InventoryItemEntity } from '../../modules/inventory/entities/inventory-item.entity';
import { EmployeeEntity } from '../../modules/hr/entities/employee.entity';

/**
 * Shared context passed to every domain seeder. Keeping the DataSource and a logger here lets
 * each seeder stay a small, independent, idempotent function.
 */
export interface SeedContext {
  ds: DataSource;
  log: (message: string) => void;
}

/** Sign-in password shared by every seeded account. DEV/DEMO ONLY. */
export const SEED_PASSWORD = 'Tekrem#2026';

/** Seed accounts keyed by a stable handle so seeders can reference each other by email. */
export const SEED_EMAILS = {
  admin: 'admin@tekrem.test',
  sales: 'sales@tekrem.test',
  finance: 'finance@tekrem.test',
  creative: 'creative@tekrem.test',
  production: 'production@tekrem.test',
  inventory: 'inventory@tekrem.test',
  operator: 'operator@tekrem.test',
} as const;

/** True when a table has no rows — the guard every seeder uses to stay idempotent. */
export async function isEmpty<T extends ObjectLiteral>(
  ds: DataSource,
  entity: EntityTarget<T>,
): Promise<boolean> {
  return (await ds.getRepository(entity).count()) === 0;
}

/** Resolve the ids of the core staff accounts plus a lookup by email. */
export async function resolveUsers(ds: DataSource): Promise<{
  byEmail: Map<string, string>;
  adminId: string;
  salesId: string;
  financeId: string;
}> {
  const rows = await ds.getRepository(UserEntity).find();
  const byEmail = new Map(rows.map((u) => [u.email.toLowerCase(), u.id]));
  const id = (email: string): string => {
    const found = byEmail.get(email.toLowerCase());
    if (!found) throw new Error(`Seed expected user ${email} to exist first`);
    return found;
  };
  return {
    byEmail,
    adminId: id(SEED_EMAILS.admin),
    salesId: id(SEED_EMAILS.sales),
    financeId: id(SEED_EMAILS.finance),
  };
}

export async function allClients(ds: DataSource): Promise<ClientEntity[]> {
  return ds.getRepository(ClientEntity).find({ order: { createdAt: 'ASC' } });
}

export async function allProjects(ds: DataSource): Promise<ProjectEntity[]> {
  return ds.getRepository(ProjectEntity).find({ order: { code: 'ASC' } });
}

export async function allSuppliers(ds: DataSource): Promise<SupplierEntity[]> {
  return ds.getRepository(SupplierEntity).find({ order: { name: 'ASC' } });
}

export async function allInventory(
  ds: DataSource,
): Promise<InventoryItemEntity[]> {
  return ds.getRepository(InventoryItemEntity).find({ order: { sku: 'ASC' } });
}

export async function allEmployees(ds: DataSource): Promise<EmployeeEntity[]> {
  return ds
    .getRepository(EmployeeEntity)
    .find({ order: { employeeNumber: 'ASC' } });
}

/* ------------------------------------------------------------------ dates */

/** Midnight today, as a base for all relative seed dates. */
export function today(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/** A Date `days` away from today (negative = past). */
export function addDays(days: number): Date {
  const d = today();
  d.setDate(d.getDate() + days);
  return d;
}

/** `YYYY-MM-DD` for a `date` column, `days` away from today. */
export function dateOnly(days = 0): string {
  return addDays(days).toISOString().slice(0, 10);
}

/** A `timestamptz` value `days` away from today. */
export function at(days = 0): Date {
  return addDays(days);
}

/* ----------------------------------------------------------------- numbers */

/** Format a number as a 2dp string for a numeric column. */
export function money(value: number): string {
  return value.toFixed(2);
}
