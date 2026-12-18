
import mongoose from "mongoose";
import User from "../../config/database";
import Conversation from "./conversation.model";
import Message from "../messages/message.model";

// Generate a unique key for two users.
function generatePairKey(userId1: string, userId2: string): string {
  return [userId1, userId2].sort().join("_");
}

// Create a new conversation or return an existing one.
export async function createOrGetConversation(
  currentUserId: string,
  otherUserId: string
) {
  if (
    !mongoose.isValidObjectId(currentUserId) ||
    !mongoose.isValidObjectId(otherUserId)
  ) {
    throw new Error("Invalid user ID.");
  }

  if (currentUserId === otherUserId) {
    throw new Error("You cannot create a conversation with yourself.");
  }

  const [currentUser, otherUser] = await Promise.all([
    User.findOne({
      _id: currentUserId,
      "contacts.userId": otherUserId,
    }).select("_id"),

    User.findOne({
      _id: otherUserId,
      "contacts.userId": currentUserId,
    }).select("_id"),
  ]);

  if (!currentUser || !otherUser) {
    throw new Error(
      "You can only create conversations with confirmed contacts."
    );
  }

  const pairKey = generatePairKey(currentUserId, otherUserId);

  const conversation = await Conversation.findOneAndUpdate(
    { pairKey },
    {
      $setOnInsert: {
        participants: [
          new mongoose.Types.ObjectId(currentUserId),
          new mongoose.Types.ObjectId(otherUserId),
        ],
        pairKey,
      },
    },
    {
      returnDocument: "after",
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );

  return conversation;
}

// Get all conversations belonging to a user, including unread counts.
export async function getUserConversations(userId: string) {
  if (!mongoose.isValidObjectId(userId)) {
    throw new Error("Invalid user ID.");
  }

  const conversations = await Conversation.find({
    participants: userId,
  })
    .populate("participants", "name email")
    .populate("lastMessage", "content sender receiver createdAt readAt")
    .sort({
      lastMessageAt: -1,
      updatedAt: -1,
    });

  const conversationsWithUnreadCounts = await Promise.all(
    conversations.map(async (conversation) => {
      const unreadCount = await Message.countDocuments({
        conversation: conversation._id,
        receiver: userId,
        readAt: null,
      });

      return {
        ...conversation.toObject(),
        unreadCount,
      };
    })
  );

  return conversationsWithUnreadCounts;
}
