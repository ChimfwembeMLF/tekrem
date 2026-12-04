/** React Query hooks for user and role administration. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AppRole } from "@/features/auth";

import {
  getNotificationPrefs,
  getUserRoles,
  listUsers,
  setNotificationPrefs,
  setUserRoles,
  setUserStatus,
  updateMe,
} from "../api";
import type { UpdateMeInput, UserStatus } from "../types";

const usersKey = ["users"] as const;

export function useUsers(query?: { page?: number; take?: number }) {
  return useQuery({
    queryKey: [...usersKey, query ?? {}],
    queryFn: () => listUsers(query),
  });
}

export function useUserRoles(id: string | null) {
  return useQuery({
    queryKey: [...usersKey, "roles", id],
    queryFn: () => getUserRoles(id as string),
    enabled: !!id,
  });
}

export function useUpdateMe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateMeInput) => updateMe(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: usersKey }),
  });
}

export function useSetRoles() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, roles }: { id: string; roles: AppRole[] }) => setUserRoles(id, roles),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: usersKey }),
  });
}

export function useNotificationPrefs() {
  return useQuery({
    queryKey: [...usersKey, "notification-prefs"],
    queryFn: getNotificationPrefs,
  });
}

export function useSetNotificationPrefs() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (preferences: Record<string, boolean>) => setNotificationPrefs(preferences),
    onSuccess: (data) =>
      queryClient.setQueryData([...usersKey, "notification-prefs"], data),
  });
}

export function useSetStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: Extract<UserStatus, "active" | "disabled">;
    }) => setUserStatus(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: usersKey }),
  });
}
