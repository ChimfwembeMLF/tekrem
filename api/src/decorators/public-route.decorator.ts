import type { CustomDecorator } from '@nestjs/common';
import { SetMetadata } from '@nestjs/common';

export const PUBLIC_ROUTE_KEY = 'public_route';

/** Skips the global JWT guard. Every route is authenticated unless marked with this. */
// eslint-disable-next-line @typescript-eslint/naming-convention -- decorator factory
export const PublicRoute = (): CustomDecorator =>
  SetMetadata(PUBLIC_ROUTE_KEY, true);
