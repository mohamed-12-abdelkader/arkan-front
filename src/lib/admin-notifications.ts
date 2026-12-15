import { apiRequest } from "@/lib/api";

export type AdminNotification = {
  id: number;
  type: string;
  title: string;
  body?: string | null;
  link?: string | null;
  resource_type?: string | null;
  resource_id?: number | null;
  meta?: Record<string, unknown> | null;
  created_at: string;
  is_read: boolean;
};

export async function fetchAdminNotifications(
  token: string,
  opts?: { limit?: number; unreadOnly?: boolean },
) {
  return apiRequest<{ items: AdminNotification[] }>("/notifications", {
    token,
    query: {
      limit: opts?.limit ?? 20,
      unread_only: opts?.unreadOnly ? "true" : undefined,
    },
  });
}

export async function fetchUnreadNotificationCount(token: string) {
  return apiRequest<{ count: number }>("/notifications/unread-count", { token });
}

export async function markNotificationsRead(
  token: string,
  body: { ids?: number[]; all?: boolean },
) {
  return apiRequest<{ ok: boolean; unread_count?: number }>("/notifications/read", {
    method: "POST",
    token,
    body,
  });
}

export async function markNotificationRead(token: string, id: number) {
  return apiRequest<{ ok: boolean }>(`/notifications/${id}/read`, {
    method: "POST",
    token,
  });
}
