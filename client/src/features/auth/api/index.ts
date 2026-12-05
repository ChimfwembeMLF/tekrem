/**
 * Auth request functions (contracts/auth.md). Every call goes through the single
 * `apiClient`; components and hooks never call `fetch`.
 */
import { apiClient } from "@/lib/api-client";

import type {
  AuthResponse,
  CurrentUser,
  LoginInput,
  RegisterInput,
  RegistrationAccepted,
} from "../types";

export function register(input: RegisterInput): Promise<RegistrationAccepted> {
  return apiClient.post<RegistrationAccepted>("/auth/register", input);
}

export function verifyEmail(token: string): Promise<AuthResponse> {
  return apiClient.post<AuthResponse>("/auth/verify-email", { token });
}

export function resendVerification(email: string): Promise<void> {
  return apiClient.post<void>("/auth/resend-verification", { email });
}

export function forgotPassword(email: string): Promise<void> {
  return apiClient.post<void>("/auth/forgot-password", { email });
}

export function resetPassword(token: string, password: string): Promise<void> {
  return apiClient.post<void>("/auth/reset-password", { token, password });
}

export function login(input: LoginInput): Promise<AuthResponse> {
  return apiClient.post<AuthResponse>("/auth/login", input);
}

export function loginWithGoogle(idToken: string): Promise<AuthResponse> {
  return apiClient.post<AuthResponse>("/auth/google", { idToken });
}

/** Renews the session from the HttpOnly refresh cookie. */
export function refresh(): Promise<boolean> {
  return apiClient.refreshSession();
}

export function logout(): Promise<void> {
  return apiClient.post<void>("/auth/logout");
}

export function me(): Promise<CurrentUser> {
  return apiClient.get<CurrentUser>("/auth/me");
}

export interface UpdateProfileInput {
  fullName?: string;
  jobTitle?: string | null;
  phone?: string | null;
  avatarUrl?: string | null;
}

/** Self-service profile edit for the signed-in user. Returns the refreshed `me` view. */
export function updateProfile(input: UpdateProfileInput): Promise<CurrentUser> {
  return apiClient.patch<CurrentUser>("/auth/me", input);
}

export interface SessionInfo {
  id: string;
  userAgent: string | null;
  ip: string | null;
  createdAt: string;
  lastUsedAt: string;
}

export function changePassword(input: {
  currentPassword?: string;
  newPassword: string;
}): Promise<void> {
  return apiClient.post<void>("/auth/change-password", input);
}

export function listSessions(): Promise<SessionInfo[]> {
  return apiClient.get<SessionInfo[]>("/auth/sessions");
}

/** Revokes every session for the user, including the current device. */
export function revokeAllSessions(): Promise<void> {
  return apiClient.post<void>("/auth/sessions/revoke-all");
}

export function linkGoogle(idToken: string): Promise<void> {
  return apiClient.post<void>("/auth/link-google", { idToken });
}

export function unlinkGoogle(): Promise<void> {
  return apiClient.post<void>("/auth/unlink-google");
}
