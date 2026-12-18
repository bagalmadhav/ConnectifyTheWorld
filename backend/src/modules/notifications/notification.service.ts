
import mongoose from 'mongoose';
import Notification, {
  NotificationType,
} from './notification.model';

import { sendToUser } from '../../websocket/ws';

export async function createNotification(data: {
  recipientId: string;
  senderId?: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
}) {
  if (!mongoose.isValidObjectId(data.recipientId)) {
    throw new Error('Invalid notification recipient ID.');
  }

  if (
    data.senderId &&
    !mongoose.isValidObjectId(data.senderId)
  ) {
    throw new Error('Invalid notification sender ID.');
  }

  // Save notification in MongoDB.
  const notification = await Notification.create({
    ...data,
    recipientId: new mongoose.Types.ObjectId(data.recipientId),
    senderId: data.senderId
      ? new mongoose.Types.ObjectId(data.senderId)
      : undefined,
  });

  // Send real-time notification to all connected recipient sessions.
  const deliveredCount = sendToUser(data.recipientId, {
    type: 'notification:new',
    data: notification.toObject(),
  });

  console.log(
    `Notification created for ${data.recipientId}. Delivered to ${deliveredCount} active socket(s).`
  );

  return notification;
}

export async function getNotifications(userId: string) {
  return Notification.find({ recipientId: userId })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
}

export async function getUnreadCount(userId: string) {
  return Notification.countDocuments({
    recipientId: userId,
    read: false,
  });
}

export async function markNotificationRead(
  userId: string,
  notificationId: string
) {
  return Notification.updateOne(
    {
      _id: notificationId,
      recipientId: userId,
    },
    { $set: { read: true } }
  );
}

export async function markAllNotificationsRead(userId: string) {
  return Notification.updateMany(
    { recipientId: userId, read: false },
    { $set: { read: true } }
  );
}

export async function deleteNotification(
  userId: string,
  notificationId: string
) {
  return Notification.deleteOne({
    _id: notificationId,
    recipientId: userId,
  });
}
