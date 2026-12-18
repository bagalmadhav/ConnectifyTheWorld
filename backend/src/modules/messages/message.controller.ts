
import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';

import {
  createMessage,
  getConversationMessages,
  markConversationMessagesRead,
} from './message.service';

import { sendToUser } from '../../websocket/ws';

const sendMessageSchema = z.object({
  conversationId: z.string(),
  content: z.string().trim().min(1).max(5000),
});

const expectedErrors = [
  'Invalid conversation or user ID.',
  'Message must contain between 1 and 5000 characters.',
  'Conversation not found or access denied.',
  'Conversation receiver not found.',
  'Messages can only be sent between confirmed contacts.',
];

function handleServiceError(
  error: unknown,
  res: Response,
  fallbackMessage: string
) {
  if (error instanceof z.ZodError) {
    res.status(400).json({
      success: false,
      message: 'Invalid request data',
      errors: error.issues,
    });
    return;
  }

  if (error instanceof Error && expectedErrors.includes(error.message)) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
    return;
  }

  console.error(fallbackMessage, error);

  res.status(500).json({
    success: false,
    message: fallbackMessage,
  });
}

// Send a message and notify the recipient through WebSocket.
export async function sendMessage(req: Request, res: Response) {
  try {
    const senderId = req.user?.id;

    if (!senderId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized user',
      });
      return;
    }

    const { conversationId, content } = sendMessageSchema.parse(req.body);

    if (
      !mongoose.isValidObjectId(senderId) ||
      !mongoose.isValidObjectId(conversationId)
    ) {
      res.status(400).json({
        success: false,
        message: 'Invalid user ID or conversation ID',
      });
      return;
    }

    const message = await createMessage(
      conversationId,
      senderId,
      content
    );

    const receiverId = String(message.receiver);

    const deliveredDevices = sendToUser(receiverId, {
      type: 'message:new',
      data: message,
    });

    console.log(
      `Message ${message._id} saved. WebSocket deliveries: ${deliveredDevices}`
    );

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: message,
    });
  } catch (error) {
    handleServiceError(error, res, 'Unable to send message');
  }
}

// Get messages from a conversation.
export async function listMessages(req: Request, res: Response) {
  try {
    const userId = req.user?.id;
    const { conversationId } = req.params;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized user',
      });
      return;
    }

    if (
      !mongoose.isValidObjectId(userId) ||
      !mongoose.isValidObjectId(conversationId)
    ) {
      res.status(400).json({
        success: false,
        message: 'Invalid user ID or conversation ID',
      });
      return;
    }

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 50);

    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1
    ) {
      res.status(400).json({
        success: false,
        message: 'Page and limit must be positive integers',
      });
      return;
    }

    const result = await getConversationMessages(
      conversationId,
      userId,
      page,
      limit
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    handleServiceError(error, res, 'Unable to retrieve messages');
  }
}

// Mark received messages as read and notify their senders.
export async function markMessagesRead(req: Request, res: Response) {
  try {
    const userId = req.user?.id;
    const { conversationId } = req.params;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized user',
      });
      return;
    }

    if (
      !mongoose.isValidObjectId(userId) ||
      !mongoose.isValidObjectId(conversationId)
    ) {
      res.status(400).json({
        success: false,
        message: 'Invalid user ID or conversation ID',
      });
      return;
    }

    const result = await markConversationMessagesRead(
      conversationId,
      userId
    );

    // Notify each sender whose messages were marked as read.
    for (const senderId of result.senderIds) {
      sendToUser(senderId, {
        type: 'message:read',
        data: {
          conversationId,
          readerId: userId,
          readAt: result.readAt,
        },
      });
    }

    res.status(200).json({
      success: true,
      message: 'Messages marked as read',
      data: {
        modifiedCount: result.modifiedCount,
        readAt: result.readAt,
      },
    });
  } catch (error) {
    handleServiceError(error, res, 'Unable to mark messages as read');
  }
}
