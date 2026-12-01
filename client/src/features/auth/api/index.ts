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
