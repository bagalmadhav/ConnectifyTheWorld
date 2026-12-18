
import { Request, Response } from 'express';
import mongoose from 'mongoose';

import {
    getNotifications,
    getUnreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
} from './notification.service';

export async function listNotifications(req: Request, res: Response) {
    try {
        const userId = req.user?.id;

        if (!userId) {
            res.status(401).json({
                success: false,
                message: 'Authentication required',
            });
            return;
        }

        const [notifications, unreadCount] = await Promise.all([
            getNotifications(userId),
            getUnreadCount(userId),
        ]);

        res.status(200).json({
            success: true,
            notifications,
            unreadCount,
        });
    } catch (error) {
        console.error('Unable to fetch notifications:', error);
        res.status(500).json({
            success: false,
            message: 'Unable to fetch notifications',
        });
    }
}

export async function markNotificationAsRead(
    req: Request,
    res: Response
) {
    try {
        const userId = req.user?.id;
        const { notificationId } = req.params;

        if (!userId) {
            res.status(401).json({
                success: false,
                message: 'Authentication required',
            });
            return;
        }

        if (!mongoose.Types.ObjectId.isValid(notificationId)) {
            res.status(400).json({
                message: 'Invalid notification ID',
            });
            return;
        }

        const result = await markNotificationRead(userId, notificationId);

        if (result.matchedCount === 0) {
            res.status(404).json({
                message: 'Notification not found',
            });
            return;
        }

        res.status(200).json({
            success: true,
            message: 'Notification marked as read',
        });
    } catch (error) {
        console.error('Unable to update notification:', error);
        res.status(500).json({
            message: 'Unable to update notification',
        });
    }
}

export async function markAllAsRead(req: Request, res: Response) {
    try {
        const userId = req.user?.id;

        if (!userId) {
            res.status(401).json({
                success: false,
                message: 'Authentication required',
            });
            return;
        }

        await markAllNotificationsRead(userId);

        res.status(200).json({
            success: true,
            message: 'All notifications marked as read',
        });
    } catch (error) {
        console.error('Unable to mark all notifications as read:', error);
        res.status(500).json({
            success: false,
            message: 'Unable to update notifications',
        });
    }
}

export async function removeNotification(req: Request, res: Response) {
    try {
        const userId = req.user?.id;
        const { notificationId } = req.params;

        if (!userId) {
            res.status(401).json({
                success: false,
                message: 'Authentication required',
            });
            return;
        }

        if (!mongoose.Types.ObjectId.isValid(notificationId)) {
            res.status(400).json({
                message: 'Invalid notification ID',
            });
            return;
        }

        const result = await deleteNotification(userId, notificationId);

        if (result.deletedCount === 0) {
            res.status(404).json({
                message: 'Notification not found',
            });
            return;
        }

        res.status(200).json({
            success: true,
            message: 'Notification deleted',
        });
    } catch (error) {
        console.error('Unable to delete notification:', error);
        res.status(500).json({
            message: 'Unable to delete notification',
        });
    }
}
