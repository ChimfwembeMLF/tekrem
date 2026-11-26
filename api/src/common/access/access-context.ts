import type { AppRole } from '../../constants';

/**
 * Who is calling, resolved once per request from the database (so role changes apply on the
 * next request, spec edge case). Replaces Supabase `auth.uid()`, `is_staff()`, `is_admin()`
 * and the portal sub-selects in RLS policies.
 */
export interface AccessContext {
  userId: string;
  sessionId: string;
  roles: AppRole[];
  /** Holds any role other than `customer` (former `is_staff`). */
  isStaff: boolean;
  /** Holds `super_admin` or `managing_director` (former `is_admin`). */
  isAdmin: boolean;
  /** Clients whose `portal_user_id` is this user (portal scope). */
  portalClientIds: string[];
}
