import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiForbiddenResponse } from '@nestjs/swagger';

export const ACCESS_LEVEL_KEY = 'access_level';

/**
 * `staff` = any non-customer role; `admin` = super_admin or managing_director;
 * `super_admin` = only super_admin (e.g. managing roles, as the former RLS required).
 */
export type AccessLevel = 'staff' | 'admin' | 'super_admin';

/** Restricts a route (or controller) to an access level. Enforced by the global AccessGuard. */
export function Access(level: AccessLevel): MethodDecorator & ClassDecorator {
  return applyDecorators(
    SetMetadata(ACCESS_LEVEL_KEY, level),
    ApiForbiddenResponse({ description: `Requires ${level} access` }),
  );
}
