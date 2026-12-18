
import { useEffect, useRef, type ReactNode } from 'react';
import { useToast } from '@chakra-ui/react';
import { useRecoilValue, useSetRecoilState } from 'recoil';

import {
  logined,
  wsURL,
  websocketstate,
  incomingCallState,
  incomingIceCandidatesState,
  incomingMessagesState,
  messageReadEventsState,
  notificationState,
  type ChatMessage,
  type MessageReadEvent,
  type AppNotification,
} from '../../recoil/atom';

export default function WebSocketProvider({
  children,
}: {
  children: ReactNode;
}) {
  const wsurl = useRecoilValue(wsURL);
  const isLogined = useRecoilValue(logined);

  const setLogined = useSetRecoilState(logined);
  const setWebSocket = useSetRecoilState(websocketstate);
  const setIncoming = useSetRecoilState(incomingCallState);
  const setIceCandidates = useSetRecoilState(
    incomingIceCandidatesState
  );
  const setIncomingMessages = useSetRecoilState(incomingMessagesState);
  const setMessageReadEvents = useSetRecoilState(messageReadEventsState);
  const setNotificationState = useSetRecoilState(notificationState);

  const toast = useToast();
  const toastRef = useRef(toast);

  useEffect(() => {
    toastRef.current = toast;
  }, [toast]);

  useEffect(() => {
    let active = true;
    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let reconnectAttempts = 0;
    let authenticationFailed = false;

    function clearReconnectTimer() {
      if (reconnectTimer !== null) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
    }

    function scheduleReconnect() {
      if (
        !active ||
        authenticationFailed ||
        reconnectTimer !== null
      ) {
        return;
      }

      reconnectAttempts++;

      const delay = Math.min(
        1000 * Math.pow(2, reconnectAttempts - 1),
        15000
      );

      console.log(
        `WebSocket reconnecting in ${delay / 1000} seconds`
      );

      reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        connect();
      }, delay);
    }

    function connect() {
      if (!active || authenticationFailed) return;

      if (
        socket &&
        (
          socket.readyState === WebSocket.CONNECTING ||
          socket.readyState === WebSocket.OPEN
        )
      ) {
        return;
      }

      clearReconnectTimer();

      console.log('Connecting to WebSocket:', wsurl);

      let currentSocket: WebSocket;

      try {
        currentSocket = new WebSocket(wsurl);
        socket = currentSocket;
      } catch (error) {
        console.error('WebSocket creation failed:', error);
        scheduleReconnect();
        return;
      }

      currentSocket.onopen = () => {
        if (!active || socket !== currentSocket) {
          currentSocket.close(1000, 'Stale connection');
          return;
        }

        reconnectAttempts = 0;
        setWebSocket(currentSocket);

        console.log('WebSocket connection established');

        toastRef.current({
          title: 'Connected',
          description: 'Connected to server',
          status: 'success',
          duration: 2000,
          isClosable: true,
        });
      };

      currentSocket.onmessage = (event) => {
        if (!active || socket !== currentSocket) return;

        let data: any;

        try {
          data = JSON.parse(event.data);
        } catch {
          console.error('Invalid WebSocket message:', event.data);
          return;
        }

        if (data.type === 'auth-error') {
          authenticationFailed = true;
          clearReconnectTimer();

          toastRef.current({
            title: 'Authentication failed',
            description: data.message || 'Please log in again.',
            status: 'error',
            duration: 5000,
            isClosable: true,
          });

          setLogined(false);
          currentSocket.close(1008, 'Authentication failed');
          return;
        }

        if (data.type === 'connected') {
          console.log('Authenticated user:', data.userId);
          return;
        }

        if (data.type === 'message:new') {
          const message = data.data as ChatMessage | undefined;

          if (!message?._id || !message.conversation) {
            console.error('Invalid incoming chat message:', data);
            return;
          }

          setIncomingMessages((previous) => {
            if (previous.some((item) => item._id === message._id)) {
              return previous;
            }

            return [...previous, message];
          });

          console.log('New chat message received:', message._id);
          return;
        }

        if (data.type === 'message:read') {
          const readEvent = data.data as MessageReadEvent | undefined;

          if (
            !readEvent?.conversationId ||
            !readEvent?.readerId ||
            !readEvent?.readAt
          ) {
            console.error('Invalid message read event:', data);
            return;
          }

          setMessageReadEvents((previous) => [
            ...previous.filter(
              (item) =>
                !(
                  item.conversationId === readEvent.conversationId &&
                  item.readerId === readEvent.readerId
                )
            ),
            readEvent,
          ]);

          console.log(
            'Messages read in conversation:',
            readEvent.conversationId
          );
          return;
        }

        if (data.type === 'notification:new') {
          const notification = data.data as
            | AppNotification
            | undefined;

          if (
            !notification?._id ||
            !notification.type ||
            !notification.title ||
            !notification.message ||
            !notification.createdAt
          ) {
            console.error('Invalid incoming notification:', data);
            return;
          }

          setNotificationState((previous) => {
            if (
              previous.items.some(
                (item) => item._id === notification._id
              )
            ) {
              return previous;
            }

            return {
              items: [notification, ...previous.items].slice(0, 100),
              unreadCount: notification.read
                ? previous.unreadCount
                : previous.unreadCount + 1,
            };
          });

          console.log(
            'New chat notification received:',
            notification._id
          );

          toastRef.current({
            title: notification.title,
            description: notification.message,
            status: 'info',
            duration: 4000,
            isClosable: true,
          });

          return;
        }

        if (data.type === 'offer') {
          console.log('Incoming call received:', data.userId);
          setIceCandidates([]);
          setIncoming(data);
          return;
        }

        if (data.type === 'ICEcandidate') {
          if (data.candidate) {
            setIceCandidates((previous) => [
              ...previous,
              data.candidate,
            ]);
          }
          return;
        }

        if (data.type === 'call-ended') {
          setIncoming(null);
          setIceCandidates([]);
          return;
        }

        if (data.type === 'call-rejected') {
          toastRef.current({
            title: 'Call unavailable',
            description: data.message || 'Call was rejected',
            status: 'warning',
            duration: 3000,
            isClosable: true,
          });
          return;
        }

        if (data.type === 'error') {
          console.error('WebSocket server error:', data.message);
        }
      };

      currentSocket.onerror = (error) => {
        console.error('WebSocket error:', error);
      };

      currentSocket.onclose = (event) => {
        console.log(
          'WebSocket closed:',
          event.code,
          event.reason
        );

        if (socket !== currentSocket) return;

        socket = null;

        setWebSocket((previous) =>
          previous === currentSocket ? null : previous
        );

        if (!active || authenticationFailed) return;

        toastRef.current({
          title: 'Disconnected',
          description: 'Attempting to reconnect...',
          status: 'error',
          duration: 3000,
          isClosable: true,
        });

        scheduleReconnect();
      };
    }

    // Do not create a WebSocket connection for logged-out users.
    if (isLogined) {
      connect();
    }

    return () => {
      active = false;
      clearReconnectTimer();

      const oldSocket = socket;
      socket = null;

      if (oldSocket) {
        oldSocket.onopen = null;
        oldSocket.onmessage = null;
        oldSocket.onerror = null;
        oldSocket.onclose = null;

        if (
          oldSocket.readyState === WebSocket.OPEN ||
          oldSocket.readyState === WebSocket.CONNECTING
        ) {
          oldSocket.close(1000, 'WebSocket provider cleanup');
        }
      }

      setWebSocket((previous) =>
        previous === oldSocket ? null : previous
      );
    };
  }, [
    wsurl,
    isLogined,
    setLogined,
    setWebSocket,
    setIncoming,
    setIceCandidates,
    setIncomingMessages,
    setMessageReadEvents,
    setNotificationState,
  ]);

  return <>{children}</>;
}
