import type { EntityManager } from 'typeorm';

const LOCK_KEY = 'tekrem.super_admins';

/**
 * Serialises every change to who holds `super_admin` (the first-account bootstrap and
 * removing the role or disabling a holder), for the rest of the current transaction.
 */
export async function lockSuperAdmins(manager: EntityManager): Promise<void> {
  await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [LOCK_KEY]);
}

/** Active users who hold `super_admin`. Call after `lockSuperAdmins` in the same transaction. */
export async function activeSuperAdminIds(
  manager: EntityManager,
): Promise<string[]> {
  const rows = await manager.query<{ user_id: string }[]>(
    `SELECT r.user_id FROM user_roles r JOIN users u ON u.id = r.user_id
      WHERE r.role = 'super_admin' AND u.status = 'active'`,
  );
  return rows.map((row) => row.user_id);
}
