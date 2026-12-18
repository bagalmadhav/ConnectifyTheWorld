
import express from 'express';
import jwtMiddleware from '../../middleware/jwtMiddleware';

import {
    sendMessage,
    listMessages,
    markMessagesRead,
} from './message.controller';

const router = express.Router();

// Send a message
router.post('/send', jwtMiddleware, sendMessage);

// Get messages from a conversation
router.get('/:conversationId', jwtMiddleware, listMessages);

// Mark received messages as read
router.patch('/:conversationId/read', jwtMiddleware, markMessagesRead);

export default router;
