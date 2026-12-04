/** User/role admin request functions. All through the single `apiClient`. */
import { apiClient } from "@/lib/api-client";
import type { PageDto } from "@/lib/api-types";
import type { AppRole } from "@/features/auth";

import type { UpdateMeInput, UserProfile, UserStatus } from "../types";

export function listUsers(query?: { page?: number; take?: number }): Promise<PageDto<UserProfile>> {
  return apiClient.get<PageDto<UserProfile>>("/users", { take: 50, ...query });
}

export function updateMe(input: UpdateMeInput): Promise<UserProfile> {
  return apiClient.patch<UserProfile>("/users/me", input);
}

export function getUserRoles(id: string): Promise<{ roles: AppRole[] }> {
  return apiClient.get<{ roles: AppRole[] }>(`/users/${id}/roles`);
}

export function setUserRoles(id: string, roles: AppRole[]): Promise<{ roles: AppRole[] }> {
  return apiClient.put<{ roles: AppRole[] }>(`/users/${id}/roles`, { roles });
}

export function setUserStatus(
  id: string,
  status: Extract<UserStatus, "active" | "disabled">,
): Promise<UserProfile> {
  return apiClient.patch<UserProfile>(`/users/${id}/status`, { status });
}

export function getNotificationPrefs(): Promise<{ preferences: Record<string, boolean> }> {
  return apiClient.get<{ preferences: Record<string, boolean> }>(
    "/users/me/notification-preferences",
  );
}

export function setNotificationPrefs(
  preferences: Record<string, boolean>,
): Promise<{ preferences: Record<string, boolean> }> {
  return apiClient.patch<{ preferences: Record<string, boolean> }>(
    "/users/me/notification-preferences",
    { preferences },
  );
}
