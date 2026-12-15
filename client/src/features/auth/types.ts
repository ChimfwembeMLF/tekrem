/**
 * Auth wire types, mirroring api/src/modules/auth DTOs
 * (client/specs/002-remove-supabase/contracts/auth.md).
 */

/** The 15 ERP roles, identical to the api `AppRole` enum. */
export type AppRole =
  | "super_admin"
  | "managing_director"
  | "creative_director"
  | "production_manager"
  | "graphic_designer"
  | "brand_specialist"
  | "sales_executive"
  | "marketing_officer"
  | "receptionist"
  | "finance_officer"
  | "inventory_officer"
  | "machine_operator"
  | "print_operator"
  | "driver"
  | "customer";

/** The signed-in user (GET /auth/me and the `user` field of AuthResponse). */
export interface CurrentUser {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  jobTitle: string | null;
  phone?: string | null;
  roles: AppRole[];
  isStaff: boolean;
  isAdmin: boolean;
  portalClientIds: string[];
  googleLinked?: boolean;
  twoFactorEnabled?: boolean;
}

/** Returned by verify-email, login, google and refresh. */
export interface AuthResponse {
  accessToken: string;
  expiresIn: number;
  user: CurrentUser;
}

/**
 * Returned by POST /auth/login instead of an AuthResponse when the account has
 * SMS two-factor enabled. Finish the sign-in at POST /auth/login/2fa.
 */
export interface TwoFactorChallenge {
  twoFactorRequired: true;
  challengeToken: string;
  phoneHint: string;
  expiresInSeconds: number;
}

/** POST /auth/2fa/request-setup — a confirmation code has been texted to the user. */
export interface TwoFactorSetup {
  phoneHint: string;
  expiresInSeconds: number;
}

/** A /auth/login response is either a full session or a 2FA challenge. */
export type LoginResult = AuthResponse | TwoFactorChallenge;

/** Narrow a login result to the 2FA-challenge branch. */
export function isTwoFactorChallenge(result: LoginResult): result is TwoFactorChallenge {
  return (result as TwoFactorChallenge).twoFactorRequired === true;
}

export interface RegisterInput {
  email: string;
  password: string;
  fullName?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

/** 202 body of POST /auth/register. */
export interface RegistrationAccepted {
  status: "pending_verification";
}
