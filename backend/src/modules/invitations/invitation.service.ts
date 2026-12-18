
import { createHash, randomBytes } from "crypto";
import User from "../../config/database";
import Invitation, {
  InvitationMethod,
} from "./invitation.model";

const INVITATION_EXPIRY_DAYS = 7;

function hashToken(token: string): string {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

export async function createInvitation(
  invitedBy: string,
  method: InvitationMethod,
  email?: string
) {
  // Validate inviter.
  const inviterExists = await User.exists({
    _id: invitedBy,
  });

  if (!inviterExists) {
    throw new Error("Inviting user does not exist");
  }

  // Email invitations must have an email address.
  if (method === "email" && !email?.trim()) {
    throw new Error(
      "Email address is required for email invitations"
    );
  }

  const normalizedEmail = email?.trim().toLowerCase();

  // Generate a cryptographically secure random token.
  const token = randomBytes(32).toString("hex");

  // Store only the token hash in MongoDB.
  const tokenHash = hashToken(token);

  const expiresAt = new Date(
    Date.now() +
      INVITATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000
  );

  const invitation = await Invitation.create({
    email: normalizedEmail,
    invitedBy,
    tokenHash,
    method,
    status: "pending",
    expiresAt,
  });

  // Return the raw token only to the caller.
  return {
    invitation,
    token,
  };
}

// Find a valid pending invitation using its raw token.
export async function findInvitationByToken(
  token: string
) {
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return null;
  }

  const tokenHash = hashToken(token);

  return Invitation.findOne({
    tokenHash,
    status: "pending",
    expiresAt: { $gt: new Date() },
  }).select("+tokenHash");
}
