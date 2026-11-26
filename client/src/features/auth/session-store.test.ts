import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AuthResponse, CurrentUser } from "./types";

const client = vi.hoisted(() => ({
  config: {} as {
    getAccessToken?: () => string | null;
    onRefreshed?: (r: AuthResponse) => void;
    onUnauthorized?: () => void;
  },
  refreshSession: vi.fn<() => Promise<boolean>>(),
  post: vi.fn(),
}));

vi.mock("@/lib/api-client", () => ({
  configureApiClient: (next: typeof client.config) => Object.assign(client.config, next),
  apiClient: { refreshSession: client.refreshSession, post: client.post },
}));

const { sessionStore, isStaff, isAdmin, hasRole, isPortalOnly } = await import("./session-store");

const user = (overrides: Partial<CurrentUser> = {}): CurrentUser => ({
  id: "u1",
  email: "ada@example.test",
  fullName: "Ada",
  avatarUrl: null,
  jobTitle: null,
  roles: ["finance_officer"],
  isStaff: true,
  isAdmin: false,
  portalClientIds: [],
  ...overrides,
});
const response = (u = user()): AuthResponse => ({ accessToken: "jwt-1", expiresIn: 900, user: u });

describe("sessionStore", () => {
  beforeEach(() => sessionStore.reset());
  afterEach(() => vi.clearAllMocks());

  it("registers its token provider with the api client", () => {
    sessionStore.signIn(response());
    expect(client.config.getAccessToken?.()).toBe("jwt-1");
  });

  it("bootstraps once by refreshing from the cookie", async () => {
    client.refreshSession.mockImplementation(async () => {
      client.config.onRefreshed?.(response());
      return true;
    });
    await Promise.all([sessionStore.bootstrap(), sessionStore.bootstrap()]);
    expect(client.refreshSession).toHaveBeenCalledTimes(1);
    expect(sessionStore.getSnapshot()).toMatchObject({ status: "signedIn", user: { id: "u1" } });
  });

  it("is signed out when there is no valid refresh cookie", async () => {
    client.refreshSession.mockResolvedValue(false);
    await sessionStore.bootstrap();
    expect(sessionStore.getSnapshot()).toMatchObject({ status: "signedOut", user: null });
  });

  it("does not refresh again once signed in", async () => {
    sessionStore.signIn(response());
    await sessionStore.bootstrap();
    expect(client.refreshSession).not.toHaveBeenCalled();
  });

  it("notifies subscribers and clears everything on sign-out", async () => {
    const listener = vi.fn();
    const unsubscribe = sessionStore.subscribe(listener);
    sessionStore.signIn(response());
    client.post.mockResolvedValue(undefined);
    await sessionStore.signOut();
    expect(client.post).toHaveBeenCalledWith("/auth/logout");
    expect(listener).toHaveBeenCalledTimes(2);
    expect(sessionStore.getSnapshot()).toMatchObject({ status: "signedOut", accessToken: null });
    unsubscribe();
  });

  it("still signs out locally when the logout request fails", async () => {
    sessionStore.signIn(response());
    client.post.mockRejectedValue(new Error("offline"));
    await sessionStore.signOut();
    expect(sessionStore.getSnapshot().status).toBe("signedOut");
  });

  it("becomes signed out when the api reports the session cannot be renewed", () => {
    sessionStore.signIn(response());
    client.config.onUnauthorized?.();
    expect(sessionStore.getSnapshot()).toMatchObject({ status: "signedOut", user: null });
  });
});

describe("role helpers", () => {
  it("derive access from the current user", () => {
    expect(isStaff(user())).toBe(true);
    expect(isAdmin(user())).toBe(false);
    expect(hasRole(user(), "finance_officer")).toBe(true);
    expect(isAdmin(user({ isAdmin: true }))).toBe(true);
    expect(isStaff(null)).toBe(false);
  });

  it("treats customers without a staff role as portal-only", () => {
    expect(isPortalOnly(user({ roles: ["customer"], isStaff: false }))).toBe(true);
    expect(isPortalOnly(user({ roles: ["customer", "driver"], isStaff: true }))).toBe(false);
    expect(isPortalOnly(user({ roles: [], isStaff: false }))).toBe(false);
  });
});
