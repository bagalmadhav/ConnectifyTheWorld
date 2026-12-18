
import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { useRecoilState, useRecoilValue } from 'recoil';
import {
  IconMessageCircle,
  IconSend,
  IconRefresh,
  IconSearch,
  IconArrowLeft,
  IconCheck,
  IconChecks,
} from '@tabler/icons-react';

import {
  apiURL,
  user,
  incomingMessagesState,
  messageReadEventsState,
  type ChatMessage,
} from '../../recoil/atom';

import './Chat.css';

interface Person {
  _id?: string;
  userId?: string;
  name?: string;
  email?: string;
}

interface Conversation {
  _id: string;
  participants: Person[];
  lastMessage?: {
    content?: string;
    createdAt?: string;
    sender?: string | Person;
    receiver?: string | Person;
    readAt?: string | null;
  } | null;
  lastMessageAt?: string;
  unreadCount?: number;
}

interface Contact {
  userId?: string;
  id?: string;
  _id?: string;
  name?: string;
  email?: string;
}

function getId(value: string | Person | undefined): string {
  if (!value) return '';
  return typeof value === 'string' ? value : value._id || '';
}

function getPersonName(person?: Person): string {
  return person?.name || person?.email || 'Unknown user';
}

export default function Chat() {
  const api = useRecoilValue(apiURL);
  const currentUser = useRecoilValue(user);

  const [incomingMessages, setIncomingMessages] =
    useRecoilState(incomingMessagesState);

  const readEvents = useRecoilValue(messageReadEventsState);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selectedConversation, setSelectedConversation] =
    useState<Conversation | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageText, setMessageText] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const currentUserId = currentUser._id;

  const getOtherParticipant = useCallback(
    (conversation: Conversation): Person | undefined => {
      return conversation.participants.find(
        (person) => getId(person._id) !== currentUserId
      );
    },
    [currentUserId]
  );

  const loadConversations = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const response = await axios.get(
        `${api}/api/conversations/list`,
        { withCredentials: true }
      );

      setConversations(response.data.conversations || []);
    } catch (err) {
      console.error('Unable to load conversations:', err);
      setError('Unable to load conversations. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [api]);

  const loadContacts = useCallback(async () => {
    try {
      const response = await axios.get(
        `${api}/api/getcontacts`,
        { withCredentials: true }
      );

      const data = response.data;

      const list = Array.isArray(data)
        ? data
        : data?.contacts ?? data?.users ?? [];

      setContacts(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Unable to load contacts:', err);
    }
  }, [api]);

  const markConversationRead = useCallback(
    async (conversationId: string) => {
      try {
        await axios.patch(
          `${api}/api/messages/${conversationId}/read`,
          {},
          { withCredentials: true }
        );

        setConversations((previous) =>
          previous.map((conversation) =>
            conversation._id === conversationId
              ? { ...conversation, unreadCount: 0 }
              : conversation
          )
        );
      } catch (err) {
        console.error('Unable to mark messages as read:', err);
      }
    },
    [api]
  );

  const loadMessages = useCallback(
    async (conversationId: string) => {
      try {
        setMessagesLoading(true);

        const response = await axios.get(
          `${api}/api/messages/${conversationId}`,
          { withCredentials: true }
        );

        const result = response.data;
        const messageList = Array.isArray(result.messages)
          ? result.messages
          : [];

        setMessages(messageList);

        await markConversationRead(conversationId);
      } catch (err) {
        console.error('Unable to load messages:', err);
      } finally {
        setMessagesLoading(false);
      }
    },
    [api, markConversationRead]
  );

  useEffect(() => {
    void loadConversations();
    void loadContacts();
  }, [loadConversations, loadContacts]);

  useEffect(() => {
    if (!selectedConversation) return;

    void loadMessages(selectedConversation._id);
  }, [selectedConversation?._id, loadMessages]);

  // Process incoming messages.
  useEffect(() => {
    if (incomingMessages.length === 0) return;

    const relevantMessages = incomingMessages;

    setMessages((previous) => {
      const knownIds = new Set(previous.map((message) => message._id));

      const newMessages = relevantMessages.filter(
        (message) => !knownIds.has(message._id)
      );

      const messagesForSelected = newMessages.filter(
        (message) =>
          getId(message.conversation) === selectedConversation?._id
      );

      return selectedConversation
        ? [...previous, ...messagesForSelected]
        : previous;
    });

    const selectedId = selectedConversation?._id;

    const selectedMessages = relevantMessages.filter(
      (message) => getId(message.conversation) === selectedId
    );

    const otherMessages = relevantMessages.filter(
      (message) => getId(message.conversation) !== selectedId
    );

    setIncomingMessages([]);

    if (selectedMessages.length > 0 && selectedId) {
      void markConversationRead(selectedId);
    }

    if (otherMessages.length > 0) {
      void loadConversations();
    }
  }, [
    incomingMessages,
    selectedConversation?._id,
    setIncomingMessages,
    markConversationRead,
    loadConversations,
  ]);

  // Apply incoming read receipts to messages sent by this user.
  useEffect(() => {
    if (readEvents.length === 0) return;

    setMessages((previous) =>
      previous.map((message) => {
        const matchingEvent = readEvents.find(
          (event) =>
            event.conversationId === getId(message.conversation) &&
            event.readerId === getId(message.receiver) &&
            getId(message.sender) === currentUserId
        );

        if (!matchingEvent) return message;

        return {
          ...message,
          readAt: matchingEvent.readAt,
        };
      })
    );
  }, [readEvents, currentUserId]);

  const openConversation = (conversation: Conversation) => {
    setSelectedConversation(conversation);

    setConversations((previous) =>
      previous.map((item) =>
        item._id === conversation._id
          ? { ...item, unreadCount: 0 }
          : item
      )
    );
  };

  const startConversation = async (contact: Contact) => {
    const otherUserId =
      contact.userId || contact.id || contact._id;

    if (!otherUserId) {
      setError('Contact ID is missing.');
      return;
    }

    try {
      const response = await axios.post(
        `${api}/api/conversations/create`,
        { otherUserId },
        { withCredentials: true }
      );

      const conversation = response.data.conversation;

      await loadConversations();
      setSelectedConversation(conversation);
      setError('');
    } catch (err) {
      console.error('Unable to create conversation:', err);
      setError('Unable to open conversation. Check your contact connection.');
    }
  };

  const sendMessage = async () => {
    if (!selectedConversation || !messageText.trim() || sending) {
      return;
    }

    const content = messageText.trim();

    try {
      setSending(true);

      const response = await axios.post(
        `${api}/api/messages/send`,
        {
          conversationId: selectedConversation._id,
          content,
        },
        { withCredentials: true }
      );

      const savedMessage = response.data.data as ChatMessage;

      setMessages((previous) => {
        if (previous.some((message) => message._id === savedMessage._id)) {
          return previous;
        }

        return [...previous, savedMessage];
      });

      setMessageText('');
      void loadConversations();
    } catch (err) {
      console.error('Unable to send message:', err);
      setError('Message could not be sent. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const filteredConversations = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return conversations;

    return conversations.filter((conversation) => {
      const person = getOtherParticipant(conversation);

      return `${person?.name || ''} ${person?.email || ''}`
        .toLowerCase()
        .includes(query);
    });
  }, [conversations, search, getOtherParticipant]);

  const filteredContacts = useMemo(() => {
    const existingParticipantIds = new Set(
      conversations.map((conversation) =>
        getId(getOtherParticipant(conversation)?._id)
      )
    );

    return contacts.filter((contact) => {
      const id = contact.userId || contact.id || contact._id;
      return id && !existingParticipantIds.has(id);
    });
  }, [contacts, conversations, getOtherParticipant]);

  const selectedPerson = selectedConversation
    ? getOtherParticipant(selectedConversation)
    : undefined;

  return (
    <div className="chat-page">
      <aside className="chat-sidebar">
        <div className="chat-heading">
          <div>
            <h2>Messages</h2>
            <p>Your conversations</p>
          </div>

          <button
            type="button"
            className="chat-icon-button"
            onClick={() => {
              void loadConversations();
              void loadContacts();
            }}
            title="Refresh conversations"
          >
            <IconRefresh size={19} />
          </button>
        </div>

        <div className="chat-search">
          <IconSearch size={18} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search conversations..."
          />
        </div>

        <div className="chat-list">
          {loading ? (
            <p className="chat-empty">Loading conversations...</p>
          ) : filteredConversations.length === 0 ? (
            <p className="chat-empty">No conversations yet.</p>
          ) : (
            filteredConversations.map((conversation) => {
              const person = getOtherParticipant(conversation);
              const name = getPersonName(person);
              const unreadCount = conversation.unreadCount || 0;

              return (
                <button
                  type="button"
                  key={conversation._id}
                  className={`chat-contact ${
                    selectedConversation?._id === conversation._id
                      ? 'active'
                      : ''
                  }`}
                  onClick={() => openConversation(conversation)}
                >
                  <div className="chat-avatar">
                    {name.charAt(0).toUpperCase()}
                  </div>

                  <div className="chat-contact-details">
                    <strong>{name}</strong>
                    <span>
                      {conversation.lastMessage?.content ||
                        'Start a conversation'}
                    </span>
                  </div>

                  {unreadCount > 0 && (
                    <span className="chat-unread-badge">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="chat-new-contact">
          <h3>Start a new chat</h3>

          {filteredContacts.length === 0 ? (
            <p>No additional contacts available.</p>
          ) : (
            filteredContacts.map((contact, index) => {
              const id =
                contact.userId || contact.id || contact._id || String(index);

              const name = contact.name || contact.email || 'Unknown user';

              return (
                <button
                  type="button"
                  key={id}
                  className="chat-new-contact-button"
                  onClick={() => void startConversation(contact)}
                >
                  <span className="chat-avatar small">
                    {name.charAt(0).toUpperCase()}
                  </span>
                  <span>{name}</span>
                </button>
              );
            })
          )}
        </div>
      </aside>

      <section className="chat-main">
        {selectedConversation ? (
          <>
            <header className="chat-main-header">
              <button
                type="button"
                className="chat-back-button"
                onClick={() => setSelectedConversation(null)}
                aria-label="Back to conversations"
              >
                <IconArrowLeft size={20} />
              </button>

              <div className="chat-avatar">
                {(selectedPerson?.name || 'U')
                  .charAt(0)
                  .toUpperCase()}
              </div>

              <div>
                <strong>{getPersonName(selectedPerson)}</strong>
                <span>Connected contact</span>
              </div>
            </header>

            <div className="chat-messages">
              {messagesLoading ? (
                <p className="chat-empty">Loading messages...</p>
              ) : messages.length === 0 ? (
                <div className="chat-first-message">
                  <IconMessageCircle size={42} />
                  <h3>Start the conversation</h3>
                  <p>Send your first message.</p>
                </div>
              ) : (
                messages.map((message) => {
                  const ownMessage = getId(message.sender) === currentUserId;

                  return (
                    <div
                      key={message._id}
                      className={`chat-message-row ${
                        ownMessage ? 'own' : 'received'
                      }`}
                    >
                      <div className="chat-message-bubble">
                        <p>{message.content}</p>

                        <div className="chat-message-meta">
                          <time>
                            {new Date(message.createdAt).toLocaleTimeString(
                              [],
                              {
                                hour: '2-digit',
                                minute: '2-digit',
                              }
                            )}
                          </time>

                          {ownMessage && (
                            message.readAt ? (
                              <IconChecks
                                size={16}
                                className="chat-read-tick"
                                title="Read"
                              />
                            ) : (
                              <IconCheck
                                size={16}
                                className="chat-sent-tick"
                                title="Sent"
                              />
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form
              className="chat-composer"
              onSubmit={(event) => {
                event.preventDefault();
                void sendMessage();
              }}
            >
              <input
                value={messageText}
                onChange={(event) => setMessageText(event.target.value)}
                placeholder="Type your message..."
                maxLength={5000}
              />

              <button
                type="submit"
                disabled={!messageText.trim() || sending}
                aria-label="Send message"
              >
                <IconSend size={20} />
              </button>
            </form>
          </>
        ) : (
          <div className="chat-welcome">
            <IconMessageCircle size={65} stroke={1.2} />
            <h2>Your messages</h2>
            <p>Select a conversation or start a new chat.</p>
          </div>
        )}
      </section>

      {error && (
        <div className="chat-error" role="alert">
          {error}
          <button type="button" onClick={() => setError('')}>
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
