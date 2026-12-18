
import express from 'express';
import jwtMiddleware from '../../middleware/jwtMiddleware';

import {
  listNotifications,
  markNotificationAsRead,
  markAllAsRead,
  removeNotification,
} from './notification.controller';

const router = express.Router();

router.get('/notifications', jwtMiddleware, listNotifications);

router.patch(
  '/notifications/read-all',
  jwtMiddleware,
  markAllAsRead
);

router.patch(
  '/notifications/:notificationId/read',
  jwtMiddleware,
  markNotificationAsRead
);

router.delete(
  '/notifications/:notificationId',
  jwtMiddleware,
  removeNotification
);

export default router;
