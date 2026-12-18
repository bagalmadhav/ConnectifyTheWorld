
import mongoose from "mongoose";
import User from "../../config/database";

// Get all contacts
export function getContacts(userId: string) {
  return User.findOne(
    { _id: userId },
    { contacts: 1 }
  );
}

// Get incoming connection requests
export function getIncomingRequests(userId: string) {
  return User.findOne(
    { _id: userId },
    { incomingRequests: 1 }
  );
}

// Get outgoing connection requests
export function getOutgoingRequests(userId: string) {
  return User.findOne(
    { _id: userId },
    { outgoingRequests: 1 }
  );
}

// Find user by email
export function findUserByEmail(email: string) {
  return User.findOne(
    { email: email.toLowerCase().trim() },
    { password: 0 }
  );
}

// Get user's contact IDs
export function getUserContactIds(userId: string) {
  return User.findOne(
    { _id: userId },
    { contacts: 1 }
  );
}

// Check whether two users are confirmed contacts
export async function areUsersConnected(
  userId: string,
  contactId: string
): Promise<boolean> {
  if (
    !mongoose.Types.ObjectId.isValid(userId) ||
    !mongoose.Types.ObjectId.isValid(contactId) ||
    userId === contactId
  ) {
    return false;
  }

  const contactExists = await User.exists({
    _id: userId,
    "contacts.userId": contactId,
  });

  return contactExists !== null;
}

// Legacy add-contact function
export async function addContact(
  userId: string,
  contact: {
    id: unknown;
    name: string;
    email: string;
  }
) {
  if (!mongoose.isValidObjectId(contact.id)) {
    throw new Error("Invalid contact ID.");
  }

  const contactObjectId = new mongoose.Types.ObjectId(
    String(contact.id)
  );

  return User.updateOne(
    {
      _id: userId,
      "contacts.userId": { $ne: contactObjectId },
    },
    {
      $push: {
        contacts: {
          userId: contactObjectId,
          name: contact.name,
          email: contact.email,
        },
      },
    }
  );
}

// Send a connection request
export async function sendConnectionRequest(
  senderId: string,
  receiverId: string
): Promise<boolean> {
  if (senderId === receiverId) {
    return false;
  }

  const sender = await User.findById(
    senderId,
    { name: 1, email: 1 }
  );

  const receiver = await User.findById(
    receiverId,
    { name: 1, email: 1 }
  );

  if (!sender || !receiver) {
    return false;
  }

  const [senderContact, receiverContact] = await Promise.all([
    User.exists({
      _id: senderId,
      "contacts.userId": receiverId,
    }),
    User.exists({
      _id: receiverId,
      "contacts.userId": senderId,
    }),
  ]);

  if (senderContact || receiverContact) {
    return false;
  }

  const existingOutgoingRequest = await User.exists({
    _id: senderId,
    "outgoingRequests.id": receiverId,
  });

  if (existingOutgoingRequest) {
    return false;
  }

  const reverseRequest = await User.exists({
    _id: receiverId,
    "outgoingRequests.id": senderId,
  });

  if (reverseRequest) {
    return false;
  }

  const senderUpdate = await User.updateOne(
    {
      _id: senderId,
      "outgoingRequests.id": { $ne: receiverId },
      "contacts.userId": { $ne: receiverId },
    },
    {
      $push: {
        outgoingRequests: {
          id: receiverId,
          name: receiver.name,
          email: receiver.email,
        },
      },
    }
  );

  if (senderUpdate.modifiedCount !== 1) {
    return false;
  }

  const receiverUpdate = await User.updateOne(
    {
      _id: receiverId,
      "incomingRequests.id": { $ne: senderId },
    },
    {
      $push: {
        incomingRequests: {
          id: senderId,
          name: sender.name,
          email: sender.email,
        },
      },
    }
  );

  if (receiverUpdate.modifiedCount !== 1) {
    await User.updateOne(
      { _id: senderId },
      {
        $pull: {
          outgoingRequests: { id: receiverId },
        },
      }
    );

    return false;
  }

  return true;
}

// Accept a connection request using a MongoDB transaction
export async function acceptConnectionRequest(
  userId: string,
  contactId: string
): Promise<
  "accepted" | "user-not-found" | "request-not-found"
> {
  const session = await mongoose.startSession();

  try {
    let result:
      | "accepted"
      | "user-not-found"
      | "request-not-found" = "request-not-found";

    await session.withTransaction(async () => {
      const currentUser = await User.findById(userId)
        .session(session);

      if (!currentUser) {
        result = "user-not-found";
        return;
      }

      const requestIndex = currentUser.incomingRequests.findIndex(
        (request) => request.id.toString() === contactId
      );

      if (requestIndex === -1) {
        result = "request-not-found";
        return;
      }

      const contactUser = await User.findById(contactId)
        .session(session);

      if (!contactUser) {
        result = "user-not-found";
        return;
      }

      const currentUserHasContact = currentUser.contacts.some(
        (contact) => contact.userId?.toString() === contactId
      );

      if (!currentUserHasContact) {
        currentUser.contacts.push({
          userId: contactUser._id,
          name: contactUser.name,
          email: contactUser.email,
        });
      }

      const contactUserHasCurrentUser = contactUser.contacts.some(
        (contact) => contact.userId?.toString() === userId
      );

      if (!contactUserHasCurrentUser) {
        contactUser.contacts.push({
          userId: currentUser._id,
          name: currentUser.name,
          email: currentUser.email,
        });
      }

      currentUser.incomingRequests.splice(requestIndex, 1);

      const outgoingRequestIndex =
        contactUser.outgoingRequests.findIndex(
          (request) => request.id.toString() === userId
        );

      if (outgoingRequestIndex !== -1) {
        contactUser.outgoingRequests.splice(
          outgoingRequestIndex,
          1
        );
      }

      await currentUser.save({ session });
      await contactUser.save({ session });

      result = "accepted";
    });

    return result;
  } finally {
    await session.endSession();
  }
}

// Cancel outgoing connection request
export async function cancelConnectionRequest(
  userId: string,
  contactId: string
) {
  await User.updateOne(
    { _id: userId },
    {
      $pull: {
        outgoingRequests: { id: contactId },
      },
    }
  );

  await User.updateOne(
    { _id: contactId },
    {
      $pull: {
        incomingRequests: { id: userId },
      },
    }
  );
}

// Reject incoming connection request
export async function rejectConnectionRequest(
  userId: string,
  contactId: string
) {
  await User.updateOne(
    { _id: userId },
    {
      $pull: {
        incomingRequests: { id: contactId },
      },
    }
  );

  await User.updateOne(
    { _id: contactId },
    {
      $pull: {
        outgoingRequests: { id: userId },
      },
    }
  );
}

// Get a contact profile by ID
export async function getContactProfile(
  userId: string,
  contactId: string
) {
  const user = await User.findOne(
    {
      _id: userId,
      contacts: {
        $elemMatch: {
          userId: contactId,
        },
      },
    },
    {
      "contacts.$": 1,
    }
  );

  return user?.contacts?.[0] ?? null;
}
