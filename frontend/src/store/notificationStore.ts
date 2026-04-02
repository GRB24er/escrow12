import { create } from 'zustand';
import api from '../services/api';
import { Notification } from '../types';

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  ws: WebSocket | null;
  loadNotifications: () => Promise<void>;
  loadUnreadCount: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  connectWebSocket: () => void;
  disconnectWebSocket: () => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  ws: null,

  loadNotifications: async () => {
    try {
      const { data } = await api.get('/notifications');
      set({ notifications: data.data.data });
    } catch {}
  },

  loadUnreadCount: async () => {
    try {
      const { data } = await api.get('/notifications/unread-count');
      set({ unreadCount: data.data.count });
    } catch {}
  },

  markAsRead: async (id) => {
    await api.put(`/notifications/${id}/read`);
    set((s) => ({
      notifications: s.notifications.map((n) => n.id === id ? { ...n, is_read: true } : n),
      unreadCount: Math.max(0, s.unreadCount - 1),
    }));
  },

  markAllAsRead: async () => {
    await api.put('/notifications/read-all');
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, is_read: true })),
      unreadCount: 0,
    }));
  },

  connectWebSocket: () => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws?token=${token}`);

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'notification') {
          set((s) => ({
            notifications: [data.notification, ...s.notifications],
            unreadCount: s.unreadCount + 1,
          }));
        }
      } catch {}
    };

    ws.onclose = () => {
      setTimeout(() => {
        if (localStorage.getItem('accessToken')) get().connectWebSocket();
      }, 5000);
    };

    set({ ws });
  },

  disconnectWebSocket: () => {
    get().ws?.close();
    set({ ws: null });
  },
}));
