import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

import type { AccessContext } from '../common/access';

/** Injects the caller's AccessContext (set by JwtStrategy) into a handler parameter. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AccessContext =>
    context.switchToHttp().getRequest<{ user: AccessContext }>().user,
);
