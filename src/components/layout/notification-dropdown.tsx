"use client";

import React, { useState, useRef, useEffect } from "react";
import { Bell, CheckCheck, Trash2, CheckCircle2, AlertCircle, Info, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNotificationStore, type Notification } from "@/store/notification-store";
import { cn } from "@/lib/utils";

const iconMap = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

const dotColorMap = {
  success: "bg-green-500",
  error: "bg-red-500",
  warning: "bg-yellow-500",
  info: "bg-blue-500",
};

function NotificationItem({ notification }: { notification: Notification }) {
  const markAsRead = useNotificationStore((s) => s.markAsRead);
  const Icon = iconMap[notification.type];

  const timeAgo = getTimeAgo(notification.createdAt);

  return (
    <button
      onClick={() => markAsRead(notification.id)}
      className={cn(
        "flex items-start gap-3 w-full px-4 py-3 text-right transition-colors",
        notification.read
          ? "bg-transparent"
          : "bg-primary-50/50 dark:bg-primary-950/20"
      )}
      dir="rtl"
    >
      <div className="relative flex-shrink-0 mt-0.5">
        <Icon className="h-4 w-4 text-surface-500" />
        {!notification.read && (
          <span
            className={cn(
              "absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full",
              dotColorMap[notification.type]
            )}
          />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p
          className={cn(
            "text-sm",
            notification.read ? "text-surface-500" : "font-medium text-foreground"
          )}
        >
          {notification.title}
        </p>
        {notification.message && (
          <p className="text-xs text-surface-400 mt-0.5 line-clamp-2">
            {notification.message}
          </p>
        )}
        <p className="text-[10px] text-surface-400 mt-1">{timeAgo}</p>
      </div>
    </button>
  );
}

export function NotificationDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { notifications, unreadCount, markAllAsRead, clearNotifications } =
    useNotificationStore();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <Button
        variant="ghost"
        size="icon"
        className="relative"
        onClick={() => setOpen(!open)}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute top-1 left-1 flex h-4 w-4 items-center justify-center rounded-full bg-error text-[9px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </Button>

      {open && (
        <div className="absolute left-0 top-full mt-1 w-80 rounded-lg border border-surface-200 bg-white shadow-lg dark:border-surface-700 dark:bg-surface-800 animate-fade-in overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-surface-200 px-4 py-3 dark:border-surface-700">
            <h3 className="text-sm font-semibold">התראות</h3>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="rounded-md p-1.5 text-xs text-surface-500 hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors"
                  title="סמן הכל כנקרא"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  onClick={clearNotifications}
                  className="rounded-md p-1.5 text-xs text-surface-500 hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors"
                  title="נקה הכל"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Notification List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-surface-100 dark:divide-surface-700">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 gap-2">
                <Bell className="h-8 w-8 text-surface-300 dark:text-surface-600" />
                <p className="text-sm text-surface-400">אין התראות חדשות</p>
              </div>
            ) : (
              notifications.slice(0, 20).map((n) => (
                <NotificationItem key={n.id} notification={n} />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function getTimeAgo(dateString: string): string {
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) return "הרגע";
  if (diffMins < 60) return `לפני ${diffMins} דקות`;
  if (diffHours < 24) return `לפני ${diffHours} שעות`;
  if (diffDays < 7) return `לפני ${diffDays} ימים`;
  return date.toLocaleDateString("he-IL");
}
