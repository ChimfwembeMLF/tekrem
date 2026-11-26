/**
 * The single source of truth for the signed-in session (replaces Supabase auth state).
 *
 * It keeps the access token and current user in memory only — never in `localStorage`
 * (Constitution V) — and wires itself into the api client so that:
 *   - every request carries the current bearer token,
 *   - a silent refresh updates the session, and
 *   - a session that cannot be renewed signs the user out.
 *
 * Components read it through `useSyncExternalStore` (see hooks).
 */
import { apiClient, configureApiClient } from "@/lib/api-client";

import type { AppRole, AuthResponse, CurrentUser } from "./types";

export interface SessionSnapshot {
  status: "signedOut" | "signedIn";
  user: CurrentUser | null;
  accessToken: string | null;
}

const SIGNED_OUT: SessionSnapshot = { status: "signedOut", user: null, accessToken: null };

let snapshot: SessionSnapshot = SIGNED_OUT;
let listeners = new Set<() => void>();
let bootstrapPromise: Promise<void> | null = null;

function emit(): void {
  for (const listener of listeners) listener();
}

function set(next: SessionSnapshot): void {
  snapshot = next;
  emit();
}

function applyAuth(response: AuthResponse): void {
  set({ status: "signedIn", user: response.user, accessToken: response.accessToken });
}

// Register with the api client once, at module load. The callbacks read the live
// `snapshot`, so a later sign-in or refresh is picked up automatically.
configureApiClient({
  getAccessToken: () => snapshot.accessToken,
  onRefreshed: (response) => applyAuth(response as AuthResponse),
  onUnauthorized: () => set({ ...SIGNED_OUT }),
});

export const sessionStore = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  getSnapshot(): SessionSnapshot {
    return snapshot;
  },

  /** Adopt the session returned by login / verify / google. */
  signIn(response: AuthResponse): void {
    applyAuth(response);
  },

  /**
   * Tries once, on app start, to restore a session from the refresh cookie.
   * Concurrent callers share the single attempt, and it is skipped once signed in.
   */
  bootstrap(): Promise<void> {
    if (snapshot.status === "signedIn") return Promise.resolve();
    bootstrapPromise ??= (async () => {
      // `apiClient.refreshSession` invokes the registered `onRefreshed` on success,
      // which flips the snapshot to signedIn. A failure leaves us signed out.
      await apiClient.refreshSession();
    })();
    return bootstrapPromise;
  },

  /** Revokes the session on the server and clears local state regardless of the result. */
  async signOut(): Promise<void> {
    try {
      await apiClient.post("/auth/logout");
    } catch {
      // The cookie/token may already be invalid; sign out locally anyway.
    }
    set({ ...SIGNED_OUT });
  },

  /** Test helper and sign-out reset: forget everything. */
  reset(): void {
    snapshot = SIGNED_OUT;
    bootstrapPromise = null;
    listeners = new Set();
  },
};

export function isStaff(user: CurrentUser | null): boolean {
  return user?.isStaff ?? false;
}

export function isAdmin(user: CurrentUser | null): boolean {
  return user?.isAdmin ?? false;
}

export function hasRole(user: CurrentUser | null, role: AppRole): boolean {
  return user?.roles.includes(role) ?? false;
}

/** A customer with no staff role sees only the client portal. */
export function isPortalOnly(user: CurrentUser | null): boolean {
  if (!user) return false;
  return user.roles.includes("customer") && !user.isStaff;
}
