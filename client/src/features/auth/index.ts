/** Public surface of the auth feature. */
export * from "./types";
export {
  sessionStore,
  isStaff,
  isAdmin,
  hasRole,
  isPortalOnly,
  type SessionSnapshot,
} from "./session-store";
export {
  useSession,
  useSignIn,
  useSignUp,
  useSignOut,
  useGoogleSignIn,
  useVerifyTwoFactor,
  useHasRole,
  useIsStaff,
  useIsAdmin,
} from "./hooks";
export { requireAuth } from "./require-auth";
export * as authApi from "./api";
export { GoogleSignInButton } from "./components/google-sign-in-button";
export { AuthShell } from "./components/auth-shell";
