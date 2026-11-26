import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { AppRole } from '../constants';
import { AccessGuard } from './access.guard';
import {
  ACCESS_LEVEL_KEY,
  type AccessLevel,
} from '../decorators/access.decorator';

function contextFor(
  level: AccessLevel | undefined,
  user: Record<string, unknown> | undefined,
) {
  const reflector = new Reflector();
  jest
    .spyOn(reflector, 'getAllAndOverride')
    .mockImplementation((key) =>
      key === ACCESS_LEVEL_KEY ? level : undefined,
    );
  const execution = {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
  return { guard: new AccessGuard(reflector), execution };
}

describe('AccessGuard', () => {
  it('allows any authenticated user when no level is declared', () => {
    const { guard, execution } = contextFor(undefined, { isStaff: false });
    expect(guard.canActivate(execution)).toBe(true);
  });

  it.each([
    ['staff', { isStaff: true, isAdmin: false }, true],
    ['staff', { isStaff: false, isAdmin: false }, false],
    ['admin', { isStaff: true, isAdmin: true }, true],
    ['admin', { isStaff: true, isAdmin: false }, false],
    [
      'super_admin',
      { isStaff: true, isAdmin: true, roles: [AppRole.SUPER_ADMIN] },
      true,
    ],
    [
      'super_admin',
      { isStaff: true, isAdmin: true, roles: [AppRole.MANAGING_DIRECTOR] },
      false,
    ],
  ] as const)('level %s with %o → allowed=%s', (level, user, allowed) => {
    const { guard, execution } = contextFor(level, user);
    if (allowed) {
      expect(guard.canActivate(execution)).toBe(true);
    } else {
      expect(() => guard.canActivate(execution)).toThrow(ForbiddenException);
    }
  });

  it('forbids when a level is required but there is no user (public route misuse)', () => {
    const { guard, execution } = contextFor('staff', undefined);
    expect(() => guard.canActivate(execution)).toThrow(ForbiddenException);
  });
});
