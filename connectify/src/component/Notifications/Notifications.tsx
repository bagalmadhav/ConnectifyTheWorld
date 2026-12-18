
import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { useRecoilState, useRecoilValue } from 'recoil';
import {
  apiURL,
  notificationState,
  type AppNotification,
} from '../../recoil/atom';

import {
  IconBell,
  IconCheck,
  IconChecks,
  IconTrash,
  IconRefresh,
  IconUserPlus,
  IconVideo,
  IconCalendarEvent,
  IconMessageCircle,
} from '@tabler/icons-react';

export default function Notifications() {
  const api = useRecoilValue(apiURL);

  const [{ items: notifications, unreadCount }, setNotificationState] =
    useRecoilState(notificationState);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchNotifications = useCallback(async () => {
    const requestStartedAt = Date.now();

    try {
      setError('');

      const response = await axios.get(`${api}/api/notifications`, {
        withCredentials: true,
      });

      const serverNotifications: AppNotification[] =
        response.data.notifications || [];

      const serverUnreadCount: number =
        response.data.unreadCount || 0;

      setNotificationState((previous) => {
        const serverIds = new Set(
          serverNotifications.map((item) => item._id)
        );

        // Preserve notifications received through WebSocket
        // while the API request was running.
        const recentSocketNotifications = previous.items.filter(
          (item) =>
            !serverIds.has(item._id) &&
            new Date(item.createdAt).getTime() >= requestStartedAt
        );

        const mergedNotifications = [
          ...serverNotifications,
          ...recentSocketNotifications,
        ]
          .sort(
            (a, b) =>
              new Date(b.createdAt).getTime() -
              new Date(a.createdAt).getTime()
          )
          .slice(0, 100);

        const additionalUnread = recentSocketNotifications.filter(
          (item) => !item.read
        ).length;

        return {
          items: mergedNotifications,
          unreadCount: serverUnreadCount + additionalUnread,
        };
      });
    } catch (err) {
      console.error('Notification fetch failed:', err);
      setError('Unable to load notifications. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [api, setNotificationState]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const markAsRead = async (id: string) => {
    try {
      await axios.patch(
        `${api}/api/notifications/${id}/read`,
        {},
        { withCredentials: true }
      );

      setNotificationState((previous) => {
        const notification = previous.items.find(
          (item) => item._id === id
        );

        if (!notification || notification.read) {
          return previous;
        }

        return {
          items: previous.items.map((item) =>
            item._id === id ? { ...item, read: true } : item
          ),
          unreadCount: Math.max(0, previous.unreadCount - 1),
        };
      });
    } catch (err) {
      console.error('Unable to mark notification as read:', err);
    }
  };

  const markAllAsRead = async () => {
    try {
      await axios.patch(
        `${api}/api/notifications/read-all`,
        {},
        { withCredentials: true }
      );

      setNotificationState((previous) => ({
        items: previous.items.map((item) => ({
          ...item,
          read: true,
        })),
        unreadCount: 0,
      }));
    } catch (err) {
      console.error('Unable to mark all as read:', err);
    }
  };

  const deleteNotification = async (id: string) => {
    try {
      await axios.delete(`${api}/api/notifications/${id}`, {
        withCredentials: true,
      });

      setNotificationState((previous) => {
        const deleted = previous.items.find(
          (item) => item._id === id
        );

        if (!deleted) {
          return previous;
        }

        return {
          items: previous.items.filter((item) => item._id !== id),
          unreadCount: deleted.read
            ? previous.unreadCount
            : Math.max(0, previous.unreadCount - 1),
        };
      });
    } catch (err) {
      console.error('Unable to delete notification:', err);
    }
  };

  const getIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'connection_request':
      case 'connection_accepted':
        return <IconUserPlus size={21} />;

      case 'incoming_call':
      case 'missed_call':
        return <IconVideo size={21} />;

      case 'meeting_invitation':
      case 'meeting_reminder':
        return <IconCalendarEvent size={21} />;

      case 'new_message':
        return <IconMessageCircle size={21} />;

      default:
        return <IconBell size={21} />;
    }
  };

  const formatDate = (date: string) => {
    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return 'Unknown date';
    }

    return parsedDate.toLocaleString([], {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  };

  return (
    <main className="notifications-page">
      <header className="notifications-header">
        <div>
          <h1>Notifications</h1>
          <p>Stay updated with your Connectify activity.</p>

          <span className="notification-count">
            {unreadCount} unread
          </span>
        </div>

        <div className="notification-toolbar">
          <button onClick={fetchNotifications} title="Refresh">
            <IconRefresh size={18} />
            Refresh
          </button>

          <button
            onClick={markAllAsRead}
            disabled={unreadCount === 0}
          >
            <IconChecks size={18} />
            Mark all as read
          </button>
        </div>
      </header>

      {loading ? (
        <div className="notification-empty">
          Loading notifications...
        </div>
      ) : error ? (
        <div className="notification-empty">
          <p>{error}</p>
          <button onClick={fetchNotifications}>
            Try again
          </button>
        </div>
      ) : notifications.length === 0 ? (
        <div className="notification-empty">
          <IconBell size={42} />
          <h2>You're all caught up</h2>
          <p>New activity will appear here.</p>
        </div>
      ) : (
        <section className="notification-list">
          {notifications.map((notification) => (
            <article
              key={notification._id}
              className={`notification-item ${
                notification.read ? 'is-read' : 'is-unread'
              }`}
            >
              <div className="notification-icon">
                {getIcon(notification.type)}
              </div>

              <div className="notification-content">
                <h3>{notification.title}</h3>
                <p>{notification.message}</p>
                <time>{formatDate(notification.createdAt)}</time>
              </div>

              <div className="notification-actions">
                {!notification.read && (
                  <button
                    onClick={() => markAsRead(notification._id)}
                    title="Mark as read"
                  >
                    <IconCheck size={18} />
                  </button>
                )}

                <button
                  onClick={() =>
                    deleteNotification(notification._id)
                  }
                  title="Delete notification"
                >
                  <IconTrash size={18} />
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
