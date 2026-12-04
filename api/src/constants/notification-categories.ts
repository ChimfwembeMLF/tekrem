/** The notification categories emitted across the app (see NotificationsService callers). */
export const NOTIFICATION_CATEGORIES = [
  'general',
  'task',
  'project',
  'production',
  'approval',
  'hr',
  'finance',
  'inventory',
  'procurement',
  'support',
] as const;

export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number];
