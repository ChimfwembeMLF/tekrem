/** Request functions for the notifications resource (api contracts: owner-scoped endpoints). */
import { apiClient } from "@/lib/api-client";
import type { PageDto } from "@/lib/api-types";

import type { Notification } from "../types";

export function listNotifications(take = 100): Promise<PageDto<Notification>> {
  return apiClient.get<PageDto<Notification>>("/notifications", {
    sort: "createdAt",
    order: "DESC",
    take,
  });
}

export function unreadCount(): Promise<{ count: number }> {
  return apiClient.get<{ count: number }>("/notifications/unread-count");
}

export function markNotificationRead(id: string): Promise<Notification> {
  return apiClient.patch<Notification>(`/notifications/${id}`, { read: true });
}

export function markAllNotificationsRead(): Promise<{ updated: number }> {
  return apiClient.post<{ updated: number }>("/notifications/read-all");
}

export function deleteNotification(id: string): Promise<void> {
  return apiClient.delete(`/notifications/${id}`);
}
