
import mongoose from "mongoose";
import { environment } from "./environment";

export async function connectDatabase(): Promise<void> {
  if (!environment.database) {
    throw new Error("DATABASE is not configured");
  }

  try {
    await mongoose.connect(environment.database, {
      serverSelectionTimeoutMS: 15000,
    });

    const db = mongoose.connection.db;

    if (!db) {
      throw new Error("MongoDB database connection is unavailable");
    }

    await db.admin().ping();

    console.log("MongoDB connected successfully");

    const hello = await db.admin().command({
      hello: 1,
    });

    const deploymentType = hello.setName
      ? "Replica Set"
      : hello.msg === "isdbgrid"
        ? "Sharded Cluster"
        : "Standalone";

    console.log("MongoDB deployment type:", deploymentType);
  } catch (error) {
    console.error(
      "MongoDB connection failed:",
      error instanceof Error ? error.message : "Unknown error"
    );

    throw error;
  }
}

// Contact schema
const contactSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
  },
});

// User schema
const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },

  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },

  password: {
    type: String,
    required: true,
  },

  // Email verification
  isEmailVerified: {
    type: Boolean,
    default: false,
  },

  emailVerificationTokenHash: {
    type: String,
    select: false,
  },

  emailVerificationExpiresAt: {
    type: Date,
    select: false,
  },

  // Last verification email sent timestamp
  emailVerificationLastSentAt: {
    type: Date,
    select: false,
  },

  // Session invalidation version
  tokenVersion: {
    type: Number,
    default: 0,
    min: 0,
  },

  contacts: [contactSchema],

  incomingRequests: [
    {
      id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
      name: {
        type: String,
        required: true,
      },
      email: {
        type: String,
        required: true,
      },
    },
  ],

  outgoingRequests: [
    {
      id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
      name: {
        type: String,
        required: true,
      },
      email: {
        type: String,
        required: true,
      },
    },
  ],
});

const User = mongoose.model("User", userSchema);

export default User;
