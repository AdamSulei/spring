import { create } from "zustand";

export type NotificationType = "success" | "error" | "info" | "warning";

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message?: string;
  read: boolean;
  createdAt: string;
}

export interface Toast {
  id: string;
  type: NotificationType;
  title: string;
  message?: string;
  duration?: number;
}

interface NotificationState {
  notifications: Notification[];
  toasts: Toast[];
  unreadCount: number;

  // Notifications
  addNotification: (n: Omit<Notification, "id" | "read" | "createdAt">) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearNotifications: () => void;

  // Toasts
  addToast: (t: Omit<Toast, "id">) => void;
  removeToast: (id: string) => void;
}

let counter = 0;
function generateId() {
  return `n-${Date.now()}-${++counter}`;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  toasts: [],
  unreadCount: 0,

  addNotification: (n) => {
    const notification: Notification = {
      id: generateId(),
      ...n,
      read: false,
      createdAt: new Date().toISOString(),
    };
    set((state) => ({
      notifications: [notification, ...state.notifications].slice(0, 50), // Keep max 50
      unreadCount: state.unreadCount + 1,
    }));
  },

  markAsRead: (id) => {
    set((state) => {
      const notification = state.notifications.find((n) => n.id === id);
      if (!notification || notification.read) return state;
      return {
        notifications: state.notifications.map((n) =>
          n.id === id ? { ...n, read: true } : n
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
      };
    });
  },

  markAllAsRead: () => {
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
      unreadCount: 0,
    }));
  },

  clearNotifications: () => {
    set({ notifications: [], unreadCount: 0 });
  },

  addToast: (t) => {
    const toast: Toast = {
      id: generateId(),
      ...t,
      duration: t.duration || 4000,
    };
    set((state) => ({
      toasts: [...state.toasts, toast],
    }));
    // Auto-remove toast after duration
    setTimeout(() => {
      get().removeToast(toast.id);
    }, toast.duration);
  },

  removeToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },
}));

// Helper function to show toast from anywhere
export function showToast(
  type: NotificationType,
  title: string,
  message?: string
) {
  useNotificationStore.getState().addToast({ type, title, message });
}

// Helper to add notification + show toast together
export function notify(
  type: NotificationType,
  title: string,
  message?: string
) {
  const store = useNotificationStore.getState();
  store.addNotification({ type, title, message });
  store.addToast({ type, title, message });
}
