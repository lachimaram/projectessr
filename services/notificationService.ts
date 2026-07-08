import { apiFetch } from "@/api";

export interface UserNotification {
  id: number;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  submission?: {
    id: number;
    name: string | null;
    status: string;
    productId?: number | null;
    product?: {
      id: number;
      name: string;
      barcode: string;
    } | null;
  } | null;
}

export async function fetchNotifications(): Promise<{
  data: UserNotification[];
  total: number;
  unreadCount: number;
}> {
  return apiFetch("/notifications");
}

export async function markNotificationRead(id: number): Promise<void> {
  await apiFetch(`/notifications/${id}/read`, { method: "PUT" });
}

export async function markAllNotificationsRead(): Promise<void> {
  await apiFetch("/notifications/read-all", { method: "PUT" });
}

export async function deleteNotification(id: number): Promise<void> {
  await apiFetch(`/notifications/${id}`, { method: "DELETE" });
}

export async function clearAllNotifications(): Promise<void> {
  await apiFetch("/notifications/clear-all", { method: "DELETE" });
}
