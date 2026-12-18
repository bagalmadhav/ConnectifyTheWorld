
import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';

import {
    createOrGetConversation,
    getUserConversations,
} from './conversation.service';

const createConversationSchema = z.object({
    otherUserId: z.string(),
});

// Create or retrieve a conversation
export async function createConversation(req: Request, res: Response) {
    try {
        const currentUserId = req.user?.id;

        if (!currentUserId) {
            res.status(401).json({
                success: false,
                message: 'Unauthorized user',
            });
            return;
        }

        const { otherUserId } = createConversationSchema.parse(req.body);

        if (
            !mongoose.isValidObjectId(currentUserId) ||
            !mongoose.isValidObjectId(otherUserId)
        ) {
            res.status(400).json({
                success: false,
                message: 'Invalid user ID',
            });
            return;
        }

        const conversation = await createOrGetConversation(
            currentUserId,
            otherUserId
        );

        res.status(200).json({
            success: true,
            message: 'Conversation retrieved successfully',
            conversation,
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            res.status(400).json({
                success: false,
                message: 'Invalid request data',
                errors: error.issues,
            });
            return;
        }

        if (error instanceof Error) {
            const expectedErrors = [
                'Invalid user ID.',
                'You cannot create a conversation with yourself.',
                'You can only create conversations with confirmed contacts.',
            ];

            if (expectedErrors.includes(error.message)) {
                res.status(400).json({
                    success: false,
                    message: error.message,
                });
                return;
            }
        }

        console.error('Error creating conversation:', error);

        res.status(500).json({
            success: false,
            message: 'Unable to create conversation',
        });
    }
}

// Get all conversations for the logged-in user
export async function listConversations(req: Request, res: Response) {
    try {
        const userId = req.user?.id;

        if (!userId) {
            res.status(401).json({
                success: false,
                message: 'Unauthorized user',
            });
            return;
        }

        if (!mongoose.isValidObjectId(userId)) {
            res.status(400).json({
                success: false,
                message: 'Invalid user ID',
            });
            return;
        }

        const conversations = await getUserConversations(userId);

        res.status(200).json({
            success: true,
            conversations,
        });
    } catch (error) {
        console.error('Error fetching conversations:', error);

        res.status(500).json({
            success: false,
            message: 'Unable to retrieve conversations',
        });
    }
}
