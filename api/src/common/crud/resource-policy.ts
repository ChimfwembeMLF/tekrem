import type { AccessContext } from '../access';

/**
 * One access rule, equivalent to a clause of the former RLS policies:
 * - `admin`  — `is_admin(auth.uid())`
 * - `staff`  — `is_staff(auth.uid())` (admins are staff too)
 * - `owner`  — `<ownerColumn> = auth.uid()`
 * - `portal` — `<portalColumn> IN (clients WHERE portal_user_id = auth.uid())`
 */
export type AccessRule = 'admin' | 'staff' | 'owner' | 'portal';

/**
 * `workflow`: the generic endpoint is disabled and writes go through dedicated workflow
 * endpoints (contracts/business-rules.md). `none`: nobody may perform the action.
 */
export type ActionRules = AccessRule[] | 'workflow' | 'none';

/** Access policy of one resource, transcribed from contracts/resources.md. */
export interface ResourcePolicy {
  read: AccessRule[];
  create: ActionRules;
  update: ActionRules;
  remove: ActionRules;
  archive: ActionRules;
  /** Entity property holding the owning user id (required when `owner` is used). */
  ownerColumn?: string;
  /** Entity property holding the client id (required when `portal` is used). */
  portalColumn?: string;
}

export type ReadCondition =
  | { column: string; equals: string }
  | { column: string; anyOf: string[] };

export type ReadScope =
  | { kind: 'all' }
  | { kind: 'filtered'; conditions: ReadCondition[] }
  | { kind: 'denied' };

function roleRuleMatches(
  rules: readonly AccessRule[],
  ctx: AccessContext,
): boolean {
  return (
    (rules.includes('admin') && ctx.isAdmin) ||
    (rules.includes('staff') && ctx.isStaff)
  );
}

function requireColumn(
  policy: ResourcePolicy,
  key: 'ownerColumn' | 'portalColumn',
): string {
  const column = policy[key];
  if (!column) {
    throw new Error(
      `ResourcePolicy uses ${
        key === 'ownerColumn' ? 'owner' : 'portal'
      } without ${key}`,
    );
  }
  return column;
}

/**
 * How a list query must be restricted for this caller. Conditions are OR-ed, like
 * permissive RLS policies.
 */
export function readScope(
  policy: ResourcePolicy,
  ctx: AccessContext,
): ReadScope {
  if (roleRuleMatches(policy.read, ctx)) {
    return { kind: 'all' };
  }
  const conditions: ReadCondition[] = [];
  if (policy.read.includes('owner')) {
    conditions.push({
      column: requireColumn(policy, 'ownerColumn'),
      equals: ctx.userId,
    });
  }
  if (policy.read.includes('portal')) {
    conditions.push({
      column: requireColumn(policy, 'portalColumn'),
      anyOf: ctx.portalClientIds,
    });
  }
  return conditions.length > 0
    ? { kind: 'filtered', conditions }
    : { kind: 'denied' };
}

/** Whether `rules` allow the caller to act on this specific (already visible) row. */
export function rowAllows(
  rules: ActionRules,
  policy: ResourcePolicy,
  ctx: AccessContext,
  row: Record<string, unknown>,
): boolean {
  if (rules === 'workflow' || rules === 'none') {
    return false;
  }
  if (roleRuleMatches(rules, ctx)) {
    return true;
  }
  if (
    rules.includes('owner') &&
    row[requireColumn(policy, 'ownerColumn')] === ctx.userId
  ) {
    return true;
  }
  if (rules.includes('portal')) {
    const clientId = row[requireColumn(policy, 'portalColumn')];
    return (
      typeof clientId === 'string' && ctx.portalClientIds.includes(clientId)
    );
  }
  return false;
}

/**
 * Whether the caller may create a row with these values. The owner column is always set by
 * the server, so an `owner` create rule only needs a signed-in caller.
 */
export function canCreate(
  policy: ResourcePolicy,
  ctx: AccessContext,
  values: Record<string, unknown>,
): boolean {
  const rules = policy.create;
  if (rules === 'workflow' || rules === 'none') {
    return false;
  }
  if (roleRuleMatches(rules, ctx) || rules.includes('owner')) {
    return true;
  }
  if (rules.includes('portal')) {
    const clientId = values[requireColumn(policy, 'portalColumn')];
    return (
      typeof clientId === 'string' && ctx.portalClientIds.includes(clientId)
    );
  }
  return false;
}

/** Whether an endpoint for this action should exist at all. */
export function isGenericAction(rules: ActionRules): rules is AccessRule[] {
  return Array.isArray(rules) && rules.length > 0;
}
