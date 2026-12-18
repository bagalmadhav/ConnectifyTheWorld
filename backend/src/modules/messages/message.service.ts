
import mongoose from 'mongoose';
import User from '../../config/database';
import Conversation from '../conversations/conversation.model';
import Message from './message.model';

// Send a message.
export async function createMessage(
  conversationId: string,
  senderId: string,
  content: string
) {
  if (
    !mongoose.isValidObjectId(conversationId) ||
    !mongoose.isValidObjectId(senderId)
  ) {
    throw new Error('Invalid conversation or user ID.');
  }

  const messageContent = content?.trim();

  if (!messageContent || messageContent.length > 5000) {
    throw new Error('Message must contain between 1 and 5000 characters.');
  }

  const conversation = await Conversation.findOne({
    _id: conversationId,
    participants: senderId,
  });

  if (!conversation) {
    throw new Error('Conversation not found or access denied.');
  }

  const receiverId = conversation.participants.find(
    (participant) => participant.toString() !== senderId
  );

  if (!receiverId) {
    throw new Error('Conversation receiver not found.');
  }

  const [senderContact, receiverContact] = await Promise.all([
    User.findOne({
      _id: senderId,
      'contacts.userId': receiverId,
    }).select('_id'),

    User.findOne({
      _id: receiverId,
      'contacts.userId': senderId,
    }).select('_id'),
  ]);

  if (!senderContact || !receiverContact) {
    throw new Error('Messages can only be sent between confirmed contacts.');
  }

  const message = await Message.create({
    conversation: conversation._id,
    sender: senderId,
    receiver: receiverId,
    content: messageContent,
    messageType: 'text',
  });

  await Conversation.findByIdAndUpdate(conversation._id, {
    lastMessage: message._id,
    lastMessageAt: message.createdAt,
  });

  return message;
}

// Get messages from a conversation.
export async function getConversationMessages(
  conversationId: string,
  userId: string,
  page = 1,
  limit = 50
) {
  if (
    !mongoose.isValidObjectId(conversationId) ||
    !mongoose.isValidObjectId(userId)
  ) {
    throw new Error('Invalid conversation or user ID.');
  }

  const conversation = await Conversation.findOne({
    _id: conversationId,
    participants: userId,
  }).select('_id');

  if (!conversation) {
    throw new Error('Conversation not found or access denied.');
  }

  const safePage = Math.max(1, Math.floor(page));
  const safeLimit = Math.min(100, Math.max(1, Math.floor(limit)));
  const skip = (safePage - 1) * safeLimit;

  const [messages, total] = await Promise.all([
    Message.find({ conversation: conversationId })
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(safeLimit)
      .populate('sender', 'name email')
      .populate('receiver', 'name email'),

    Message.countDocuments({ conversation: conversationId }),
  ]);

  return {
    messages,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
}

// Mark received messages as read.
export async function markConversationMessagesRead(
  conversationId: string,
  userId: string
) {
  if (
    !mongoose.isValidObjectId(conversationId) ||
    !mongoose.isValidObjectId(userId)
  ) {
    throw new Error('Invalid conversation or user ID.');
  }

  const conversation = await Conversation.findOne({
    _id: conversationId,
    participants: userId,
  }).select('_id');

  if (!conversation) {
    throw new Error('Conversation not found or access denied.');
  }

  // Find unread messages before updating them, so we know whom to notify.
  const unreadMessages = await Message.find({
    conversation: conversationId,
    receiver: userId,
    readAt: null,
  }).select('sender');

  if (unreadMessages.length === 0) {
    return {
      modifiedCount: 0,
      readAt: null,
      senderIds: [],
    };
  }

  const readAt = new Date();

  const result = await Message.updateMany(
    {
      conversation: conversationId,
      receiver: userId,
      readAt: null,
    },
    {
      $set: { readAt },
    }
  );

  const senderIds = [
    ...new Set(
      unreadMessages.map((message) => message.sender.toString())
    ),
  ];

  return {
    modifiedCount: result.modifiedCount,
    readAt,
    senderIds,
  };
}
