
import express from 'express';

import authRoutes from '../modules/auth/auth.routes';
import userRoutes from '../modules/users/user.routes';
import contactRoutes from '../modules/contacts/contacts.routes';
import notificationRoutes from '../modules/notifications/notification.routes';
import conversationRoutes from '../modules/conversations/conversation.routes';
import messageRoutes from '../modules/messages/message.routes';
import invitationRoutes from "../modules/invitations/invitation.routes";

const router = express.Router();

router.use(authRoutes);
router.use(userRoutes);
router.use(contactRoutes);
router.use(notificationRoutes);
router.use('/conversations', conversationRoutes);
router.use('/messages', messageRoutes);
router.use("/invitations", invitationRoutes);

// Keep this as the final route.
router.use((_req, res) => {
    res.status(404).json({
        success: false,
        message: 'API endpoint not found',
    });
});

export default router;
