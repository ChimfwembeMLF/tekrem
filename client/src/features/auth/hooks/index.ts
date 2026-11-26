/**
 * React Query + external-store hooks over the session store and auth api.
 * Routes and components use these; they never touch `apiClient` or the store directly.
 */
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

import { login as loginRequest, loginWithGoogle, register as registerRequest } from "../api";
import { hasRole, isAdmin, isStaff, sessionStore, type SessionSnapshot } from "../session-store";
import type { AppRole, AuthResponse, LoginInput, RegisterInput } from "../types";

/** Subscribe a component to the current session. */
export function useSession(): SessionSnapshot {
  return useSyncExternalStore(
    sessionStore.subscribe,
    sessionStore.getSnapshot,
    sessionStore.getSnapshot,
  );
}

export function useSignIn() {
  return useMutation({
    mutationFn: (input: LoginInput) => loginRequest(input),
    onSuccess: (response: AuthResponse) => sessionStore.signIn(response),
  });
}

export function useGoogleSignIn() {
  return useMutation({
    mutationFn: (idToken: string) => loginWithGoogle(idToken),
    onSuccess: (response: AuthResponse) => sessionStore.signIn(response),
  });
}

export function useSignUp() {
  return useMutation({
    mutationFn: (input: RegisterInput) => registerRequest(input),
  });
}

export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => sessionStore.signOut(),
    onSuccess: () => {
      queryClient.clear();
    },
  });
}

/** Derive a role check from the current session. */
export function useHasRole(role: AppRole): boolean {
  const { user } = useSession();
  return hasRole(user, role);
}

export function useIsStaff(): boolean {
  return isStaff(useSession().user);
}

export function useIsAdmin(): boolean {
  return isAdmin(useSession().user);
}
