export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string | null;
  link: string | null;
  category: string;
  read: boolean;
  createdAt: string;
}
