
import { atom } from 'recoil';

// API configuration
// Development uses the local backend.
// Production uses the same-origin Cloudflare Pages proxy.
const API_URL = import.meta.env.DEV
  ? (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '')
  : '';

// WebSocket configuration
// Development uses the configured local WebSocket URL.
// Production uses the same-origin Cloudflare Pages WebSocket proxy.
const WS_URL = import.meta.env.DEV
  ? (
      import.meta.env.VITE_WS_URL ||
      `ws://${window.location.hostname}:3000`
    )
  : `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws`;

export const logined = atom<boolean>({
  key: 'logined',
  default: false,
});

export const user = atom({
  key: 'user',
  default: {
    name: '',
    email: '',
    _id: '',
  },
});

export const websocketstate = atom<WebSocket | null>({
  key: 'websocketstate',
  default: null,
});

export const apiURL = atom<string>({
  key: 'api',
  default: API_URL,
});

export const wsURL = atom<string>({
  key: 'ws',
  default: WS_URL,
});

export const authLoading = atom<boolean>({
  key: 'authLoading',
  default: true,
});

export interface IncomingCall {
  type: string;
  offer: RTCSessionDescriptionInit;
  userId: string;
  name: string;
}

export const incomingCallState = atom<IncomingCall | null>({
  key: 'incomingCallState',
  default: null,
});

export const incomingIceCandidatesState = atom<RTCIceCandidateInit[]>({
  key: 'incomingIceCandidatesState',
  default: [],
});

export interface ChatMessage {
  _id: string;
  conversation: string;
  sender:
    | string
    | {
        _id: string;
        name?: string;
        email?: string;
      };
  receiver:
    | string
    | {
        _id: string;
        name?: string;
        email?: string;
      };
  content: string;
  messageType: 'text';
  readAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface MessageReadEvent {
  conversationId: string;
  readerId: string;
  readAt: string | null;
}

export const incomingMessagesState = atom<ChatMessage[]>({
  key: 'incomingMessagesState',
  default: [],
});

export const messageReadEventsState = atom<MessageReadEvent[]>({
  key: 'messageReadEventsState',
  default: [],
});

// Notification types
export type NotificationType =
  | 'connection_request'
  | 'connection_accepted'
  | 'incoming_call'
  | 'missed_call'
  | 'meeting_invitation'
  | 'meeting_reminder'
  | 'new_message';

export interface AppNotification {
  _id: string;
  recipientId: string;
  senderId?: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  link?: string;
  createdAt: string;
}

export interface NotificationState {
  items: AppNotification[];
  unreadCount: number;
}

export const notificationState = atom<NotificationState>({
  key: 'notificationState',
  default: {
    items: [],
    unreadCount: 0,
  },
});
