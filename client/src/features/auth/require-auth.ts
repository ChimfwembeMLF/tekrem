/**
 * Route guard for `beforeLoad` (replaces `supabase.auth.getUser`).
 *
 * It restores the session from the refresh cookie once, then redirects to `/auth`
 * (keeping the attempted path in a `redirect` search param) when there is no session.
 */
import { redirect } from "@tanstack/react-router";

import { sessionStore } from "./session-store";
import type { CurrentUser } from "./types";

export async function requireAuth(opts: { href: string }): Promise<{ user: CurrentUser }> {
  await sessionStore.bootstrap();
  const { status, user } = sessionStore.getSnapshot();
  if (status !== "signedIn" || !user) {
    throw redirect({ to: "/auth", search: { redirect: opts.href } });
  }
  return { user };
}
