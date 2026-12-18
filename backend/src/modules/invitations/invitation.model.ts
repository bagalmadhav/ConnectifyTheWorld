
import mongoose, { Document, Schema } from "mongoose";

export type InvitationStatus =
  | "pending"
  | "accepted"
  | "revoked";

export type InvitationMethod =
  | "email"
  | "link";

export interface IInvitation extends Document {
  email?: string;
  invitedBy: mongoose.Types.ObjectId;
  tokenHash: string;
  status: InvitationStatus;
  method: InvitationMethod;
  expiresAt: Date;
  acceptedAt?: Date;
  acceptedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const invitationSchema = new Schema<IInvitation>(
  {
    email: {
      type: String,
      lowercase: true,
      trim: true,
      required: function () {
        return this.method === "email";
      },
    },

    invitedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    tokenHash: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },

    status: {
      type: String,
      enum: ["pending", "accepted", "revoked"],
      default: "pending",
      required: true,
    },

    method: {
      type: String,
      enum: ["email", "link"],
      required: true,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    acceptedAt: {
      type: Date,
    },

    acceptedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

// Efficiently find invitations belonging to a user.
invitationSchema.index({
  invitedBy: 1,
  email: 1,
  status: 1,
});

// Automatically remove expired invitation documents.
invitationSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

const Invitation = mongoose.model<IInvitation>(
  "Invitation",
  invitationSchema
);

export default Invitation;
