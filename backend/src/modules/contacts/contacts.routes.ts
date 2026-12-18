
import express from 'express';
import jwtMiddleware from '../../middleware/jwtMiddleware';

import {
  acceptRequest,
  addContactByEmail,
  cancelRequest,
  getContactProfileById,
  listContacts,
  listIncomingRequests,
  listOutgoingRequests,
  rejectRequest,
  sendRequest,
} from './contacts.controller';

const router = express.Router();

router.get('/getcontacts', jwtMiddleware, listContacts);
router.post('/adduser', jwtMiddleware, addContactByEmail);

// Contact profile
router.get('/contacts/:contactId', jwtMiddleware, getContactProfileById);

// Connection requests
router.get('/request/incoming', jwtMiddleware, listIncomingRequests);
router.get('/request/outgoing', jwtMiddleware, listOutgoingRequests);
router.post('/request/accept', jwtMiddleware, acceptRequest);
router.post('/request/send', jwtMiddleware, sendRequest);
router.post('/request/cancle', jwtMiddleware, cancelRequest);
router.post('/request/reject', jwtMiddleware, rejectRequest);

export default router;
