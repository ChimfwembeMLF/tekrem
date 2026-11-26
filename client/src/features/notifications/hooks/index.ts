/** React Query hooks for notifications. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  unreadCount,
} from "../api";

export const notificationsKey = ["notifications"] as const;

export function useNotifications(take = 100) {
  return useQuery({
    queryKey: [...notificationsKey, take],
    queryFn: () => listNotifications(take),
  });
}

export function useUnreadCount() {
  return useQuery({
    queryKey: [...notificationsKey, "unread-count"],
    queryFn: unreadCount,
  });
}

export function useMarkRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notificationsKey }),
  });
}

export function useMarkAllRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => markAllNotificationsRead(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notificationsKey }),
  });
}
