"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatDateTime } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/lib/toast";
import {
  fetchAdminNotifications,
  fetchUnreadNotificationCount,
  markNotificationRead,
  markNotificationsRead,
  type AdminNotification,
} from "@/lib/admin-notifications";

const POLL_MS = 20_000;

function BellIcon({ open }: { open?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M6.5 10.2a5.5 5.5 0 0 1 11 0c0 4.2 1.5 5.5 1.5 5.5H5s1.5-1.3 1.5-5.5Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
        opacity={open ? 1 : 0.95}
      />
      <path
        d="M10 18.2a2 2 0 0 0 4 0"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

type Props = {
  /** admin = لوحة التحكم، store = نافبار المتجر */
  variant?: "admin" | "store";
};

export function AdminNotifications({ variant = "admin" }: Props) {
  const { accessToken, canAccessDashboard, hasPermission } = useAuth();
  const { notify } = useToast();
  const allowed =
    canAccessDashboard || hasPermission("orders.read") || hasPermission("dashboard.read");

  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AdminNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const knownMaxId = useRef(0);
  const primed = useRef(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const refresh = useCallback(async () => {
    if (!accessToken || !allowed) return;
    try {
      const [list, count] = await Promise.all([
        fetchAdminNotifications(accessToken, { limit: 15 }),
        fetchUnreadNotificationCount(accessToken),
      ]);
      const nextItems = list.items || [];
      const nextUnread = count.count || 0;
      const maxId = nextItems.reduce((m, n) => Math.max(m, n.id), 0);

      if (primed.current && maxId > knownMaxId.current) {
        const fresh = nextItems.filter((n) => n.id > knownMaxId.current && !n.is_read);
        if (fresh.length === 1) {
          notify(`${fresh[0].title}: ${fresh[0].body || ""}`.trim(), "info");
        } else if (fresh.length > 1) {
          notify(`${fresh.length} إشعارات طلبات جديدة`, "info");
        }
      }

      if (maxId > knownMaxId.current) knownMaxId.current = maxId;
      primed.current = true;
      setItems(nextItems);
      setUnread(nextUnread);
    } catch {
      // keep previous state on transient errors
    }
  }, [accessToken, allowed, notify]);

  useEffect(() => {
    if (!accessToken || !allowed) return;
    void refresh();
    const timer = window.setInterval(() => void refresh(), POLL_MS);
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [accessToken, allowed, refresh]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!allowed) return null;

  const onToggle = async () => {
    const next = !open;
    setOpen(next);
    if (next) {
      setLoading(true);
      await refresh();
      setLoading(false);
    }
  };

  const onItemClick = async (n: AdminNotification) => {
    if (!accessToken || n.is_read) {
      setOpen(false);
      return;
    }
    try {
      await markNotificationRead(accessToken, n.id);
      setItems((prev) =>
        prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)),
      );
      setUnread((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
    setOpen(false);
  };

  const onMarkAll = async () => {
    if (!accessToken || unread === 0) return;
    try {
      const res = await markNotificationsRead(accessToken, { all: true });
      setItems((prev) => prev.map((x) => ({ ...x, is_read: true })));
      setUnread(res.unread_count ?? 0);
    } catch {
      // ignore
    }
  };

  const rootClass =
    variant === "store" ? "admin-notify admin-notify--store" : "admin-notify admin-notify--admin";

  return (
    <div className={rootClass} ref={rootRef}>
      <button
        type="button"
        className={`admin-notify__btn${unread > 0 ? " has-unread" : ""}`}
        aria-label={unread > 0 ? `${unread} إشعارات غير مقروءة` : "الإشعارات"}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => void onToggle()}
      >
        <BellIcon open={open} />
        {variant === "admin" ? (
          <span className="admin-notify__label">إشعارات</span>
        ) : null}
        {unread > 0 ? (
          <span className="admin-notify__badge">{unread > 99 ? "99+" : unread}</span>
        ) : null}
      </button>

      {open ? (
        <div className="admin-notify__panel" role="dialog" aria-label="إشعارات الأدمن">
          <div className="admin-notify__head">
            <div>
              <strong>الإشعارات</strong>
              <p>{unread > 0 ? `${unread} غير مقروء` : "لا يوجد جديد"}</p>
            </div>
            <button
              type="button"
              className="admin-notify__mark"
              disabled={unread === 0}
              onClick={() => void onMarkAll()}
            >
              تعليم الكل كمقروء
            </button>
          </div>

          <div className="admin-notify__list">
            {loading && items.length === 0 ? (
              <p className="admin-notify__empty">جاري التحميل…</p>
            ) : items.length === 0 ? (
              <p className="admin-notify__empty">لا توجد إشعارات بعد</p>
            ) : (
              items.map((n) => (
                <Link
                  key={n.id}
                  href={n.link || "/admin/orders"}
                  className={`admin-notify__item${n.is_read ? "" : " is-unread"}`}
                  onClick={() => void onItemClick(n)}
                >
                  <span className="admin-notify__dot" aria-hidden />
                  <span className="admin-notify__copy">
                    <strong>{n.title}</strong>
                    {n.body ? <span>{n.body}</span> : null}
                    <time dateTime={n.created_at}>{formatDateTime(n.created_at)}</time>
                  </span>
                </Link>
              ))
            )}
          </div>

          <Link
            href="/admin/orders"
            className="admin-notify__footer"
            onClick={() => setOpen(false)}
          >
            عرض كل الطلبات
          </Link>
        </div>
      ) : null}
    </div>
  );
}
