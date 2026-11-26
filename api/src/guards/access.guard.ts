import {
  ForbiddenException,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import type { AccessContext } from '../common/access';
import { AppRole } from '../constants';
import {
  ACCESS_LEVEL_KEY,
  type AccessLevel,
} from '../decorators/access.decorator';

const ALLOWED: Record<AccessLevel, (user: AccessContext) => boolean> = {
  staff: (user) => user.isStaff,
  admin: (user) => user.isAdmin,
  super_admin: (user) => user.roles.includes(AppRole.SUPER_ADMIN),
};

const MESSAGES: Record<AccessLevel, string> = {
  staff: 'Staff access required',
  admin: 'Administrator access required',
  super_admin: 'Super administrator access required',
};

/** Global guard enforcing @Access(level). Runs after JwtAuthGuard. */
@Injectable()
export class AccessGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const level = this.reflector.getAllAndOverride<AccessLevel | undefined>(
      ACCESS_LEVEL_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!level) {
      return true;
    }
    const user = context
      .switchToHttp()
      .getRequest<{ user?: AccessContext }>().user;
    if (!user || !ALLOWED[level](user)) {
      throw new ForbiddenException(MESSAGES[level]);
    }
    return true;
  }
}
