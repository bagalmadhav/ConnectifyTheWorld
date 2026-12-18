
import express from 'express';
import jwtMiddleware from '../../middleware/jwtMiddleware';

import {
    createConversation,
    listConversations,
} from './conversation.controller';

const router = express.Router();

// Create or retrieve a conversation
router.post('/create', jwtMiddleware, createConversation);

// Get all conversations for the logged-in user
router.get('/list', jwtMiddleware, listConversations);

export default router;
