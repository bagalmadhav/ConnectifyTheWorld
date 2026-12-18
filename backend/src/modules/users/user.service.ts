
import bcrypt from "bcryptjs";
import User from "../../config/database";

// Get user details without exposing the password.
export function getUserDetails(userId: string) {
  return User.findOne(
    { _id: userId },
    { password: 0 }
  );
}

// Find a user by email.
export function findUserByEmail(email: string) {
  return User.findOne(
    { email: email.trim().toLowerCase() },
    {
      name: 1,
      email: 1,
      _id: 1,
    }
  );
}

// Escape special characters before using user input in a regex.
function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Search users by name or email.
export function searchUsers(
  query: string,
  currentUserId: string
) {
  const searchTerm = escapeRegex(query.trim());
  const searchRegex = new RegExp(searchTerm, "i");

  return User.find(
    {
      _id: { $ne: currentUserId },
      $or: [
        { name: searchRegex },
        { email: searchRegex },
      ],
    },
    {
      name: 1,
      email: 1,
    }
  )
    .sort({ name: 1 })
    .limit(20)
    .lean();
}

// Update the user's profile name.
export async function updateUserProfile(
  userId: string,
  name: string
) {
  return User.findByIdAndUpdate(
    userId,
    {
      $set: {
        name: name.trim(),
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  ).select(
    "-password -emailVerificationTokenHash -emailVerificationExpiresAt"
  );
}

// Change password and invalidate existing JWT sessions.
export async function changeUserPassword(
  userId: string,
  currentPassword: string,
  newPassword: string
) {
  const user = await User.findById(userId).select("+password");

  if (!user) {
    return { status: "not-found" as const };
  }

  const passwordMatches = await bcrypt.compare(
    currentPassword,
    user.password
  );

  if (!passwordMatches) {
    return { status: "invalid-password" as const };
  }

  const newHashedPassword = await bcrypt.hash(
    newPassword,
    12
  );

  // Update only if the password has not changed since it was read.
  // Increment tokenVersion to invalidate previously issued JWTs.
  const updatedUser = await User.findOneAndUpdate(
    {
      _id: userId,
      password: user.password,
    },
    {
      $set: {
        password: newHashedPassword,
      },
      $inc: {
        tokenVersion: 1,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  if (!updatedUser) {
    return { status: "conflict" as const };
  }

  return { status: "success" as const };
}
