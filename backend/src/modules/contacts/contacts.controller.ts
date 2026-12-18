
import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';

import { createNotification } from '../notifications/notification.service';

import {
  acceptConnectionRequest,
  cancelConnectionRequest,
  findUserByEmail,
  getContacts,
  getContactProfile,
  getIncomingRequests,
  getOutgoingRequests,
  rejectConnectionRequest,
  sendConnectionRequest,
} from './contacts.service';

// Request validation
// The authenticated user ID must come from JWT, not the request body.
const requestSchema = z.object({
  contact_id: z.string(),
});

const emailSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
});

// Validate MongoDB ObjectIds
function isValidObjectId(id: string): boolean {
  return mongoose.Types.ObjectId.isValid(id);
}

// Create notification without failing the main operation
async function notifySafely(notification: {
  recipientId: string;
  senderId: string;
  type: 'connection_request' | 'connection_accepted';
  title: string;
  message: string;
  link: string;
}) {
  try {
    await createNotification(notification);
  } catch (error) {
    console.error(
      'Operation completed, but notification creation failed:',
      error
    );
  }
}

// Get all contacts
export async function listContacts(req: Request, res: Response) {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized user',
      });
      return;
    }

    if (!isValidObjectId(userId)) {
      res.status(400).json({
        success: false,
        message: 'Invalid user ID',
      });
      return;
    }

    const response = await getContacts(userId);

    if (!response) {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      contacts: response.contacts,
    });
  } catch (error) {
    console.error('Error fetching contacts:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to retrieve contacts',
    });
  }
}

// Get incoming connection requests
export async function listIncomingRequests(
  req: Request,
  res: Response
) {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized user',
      });
      return;
    }

    if (!isValidObjectId(userId)) {
      res.status(400).json({
        success: false,
        message: 'Invalid user ID',
      });
      return;
    }

    const response = await getIncomingRequests(userId);

    if (!response) {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      contacts: response.incomingRequests,
    });
  } catch (error) {
    console.error('Error fetching incoming requests:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to retrieve incoming requests',
    });
  }
}

// Get outgoing connection requests
export async function listOutgoingRequests(
  req: Request,
  res: Response
) {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized user',
      });
      return;
    }

    if (!isValidObjectId(userId)) {
      res.status(400).json({
        success: false,
        message: 'Invalid user ID',
      });
      return;
    }

    const response = await getOutgoingRequests(userId);

    if (!response) {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      contacts: response.outgoingRequests,
    });
  } catch (error) {
    console.error('Error fetching outgoing requests:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to retrieve outgoing requests',
    });
  }
}

// Add a contact using email by sending a connection request
export async function addContactByEmail(
  req: Request,
  res: Response
) {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized user',
      });
      return;
    }

    if (!isValidObjectId(userId)) {
      res.status(400).json({
        success: false,
        message: 'Invalid user ID',
      });
      return;
    }

    const { email } = emailSchema.parse(req.body);

    const contact = await findUserByEmail(email.toLowerCase());

    if (!contact) {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    const contactId = contact._id.toString();

    if (contactId === userId) {
      res.status(400).json({
        success: false,
        message: 'You cannot send a request to yourself',
      });
      return;
    }

    const sent = await sendConnectionRequest(
      userId,
      contactId
    );

    if (!sent) {
      res.status(409).json({
        success: false,
        message:
          'Request could not be sent. You may already be connected or have a pending request.',
      });
      return;
    }

    await notifySafely({
      recipientId: contactId,
      senderId: userId,
      type: 'connection_request',
      title: 'New connection request',
      message: 'You have received a new connection request.',
      link: '/request',
    });

    res.status(201).json({
      success: true,
      message: 'Connection request sent successfully',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        message: 'Invalid email address',
        errors: error.issues,
      });
      return;
    }

    console.error('Error adding contact:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to send connection request',
    });
  }
}

// Send a connection request using contact ID
export async function sendRequest(req: Request, res: Response) {
  try {
    const user_id = req.user?.id;

    if (!user_id) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
      return;
    }

    const { contact_id } = requestSchema.parse(req.body);

    if (
      !isValidObjectId(user_id) ||
      !isValidObjectId(contact_id)
    ) {
      res.status(400).json({
        success: false,
        message: 'Invalid user ID or contact ID',
      });
      return;
    }

    if (user_id === contact_id) {
      res.status(400).json({
        success: false,
        message: 'You cannot send a request to yourself',
      });
      return;
    }

    const sent = await sendConnectionRequest(
      user_id,
      contact_id
    );

    if (!sent) {
      res.status(409).json({
        success: false,
        message:
          'Request could not be sent. The user may not exist, you may already be connected, or a request may already be pending.',
      });
      return;
    }

    await notifySafely({
      recipientId: contact_id,
      senderId: user_id,
      type: 'connection_request',
      title: 'New connection request',
      message: 'You have received a new connection request.',
      link: '/request',
    });

    res.status(201).json({
      success: true,
      message: 'Request sent successfully',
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

    console.error('Error sending connection request:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to send connection request',
    });
  }
}

// Accept a connection request
export async function acceptRequest(req: Request, res: Response) {
  try {
    const user_id = req.user?.id;

    if (!user_id) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
      return;
    }

    const { contact_id } = requestSchema.parse(req.body);

    if (
      !isValidObjectId(user_id) ||
      !isValidObjectId(contact_id)
    ) {
      res.status(400).json({
        success: false,
        message: 'Invalid user ID or contact ID',
      });
      return;
    }

    const result = await acceptConnectionRequest(
      user_id,
      contact_id
    );

    if (result === 'user-not-found') {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    if (result === 'request-not-found') {
      res.status(404).json({
        success: false,
        message: 'Contact request not found',
      });
      return;
    }

    await notifySafely({
      recipientId: contact_id,
      senderId: user_id,
      type: 'connection_accepted',
      title: 'Connection request accepted',
      message: 'Your connection request has been accepted.',
      link: '/dashboard/contacts',
    });

    res.status(200).json({
      success: true,
      message: 'Connection request accepted successfully',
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

    console.error('Error accepting connection request:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to accept connection request',
    });
  }
}

// Cancel an outgoing connection request
export async function cancelRequest(req: Request, res: Response) {
  try {
    const user_id = req.user?.id;

    if (!user_id) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
      return;
    }

    const { contact_id } = requestSchema.parse(req.body);

    if (
      !isValidObjectId(user_id) ||
      !isValidObjectId(contact_id)
    ) {
      res.status(400).json({
        success: false,
        message: 'Invalid user ID or contact ID',
      });
      return;
    }

    await cancelConnectionRequest(user_id, contact_id);

    res.status(200).json({
      success: true,
      message: 'Connection request cancelled successfully',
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

    console.error('Error cancelling connection request:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to cancel connection request',
    });
  }
}

// Reject an incoming connection request
export async function rejectRequest(req: Request, res: Response) {
  try {
    const user_id = req.user?.id;

    if (!user_id) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
      return;
    }

    const { contact_id } = requestSchema.parse(req.body);

    if (
      !isValidObjectId(user_id) ||
      !isValidObjectId(contact_id)
    ) {
      res.status(400).json({
        success: false,
        message: 'Invalid user ID or contact ID',
      });
      return;
    }

    await rejectConnectionRequest(user_id, contact_id);

    res.status(200).json({
      success: true,
      message: 'Connection request rejected successfully',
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

    console.error('Error rejecting connection request:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to reject connection request',
    });
  }
}

// Get a contact profile by ID
export async function getContactProfileById(
  req: Request,
  res: Response
) {
  try {
    const userId = req.user?.id;
    const { contactId } = req.params;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized user',
      });
      return;
    }

    if (
      !isValidObjectId(userId) ||
      !isValidObjectId(contactId)
    ) {
      res.status(400).json({
        success: false,
        message: 'Invalid user ID or contact ID',
      });
      return;
    }

    const contact = await getContactProfile(
      userId,
      contactId
    );

    if (!contact) {
      res.status(404).json({
        success: false,
        message: 'Contact not found or not connected',
      });
      return;
    }

    res.status(200).json({
      success: true,
      contact,
    });
  } catch (error) {
    console.error('Unable to retrieve contact profile:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to retrieve contact profile',
    });
  }
}
