
import bcrypt from "bcryptjs";
import User from "../../config/database";

export async function registerUser(
  name: string,
  email: string,
  password: string
) {
  const normalizedEmail = email.trim().toLowerCase();

  // Check whether the email already exists.
  const existingUser = await User.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    return null;
  }

  // Hash the password before saving.
  const hashedPassword = await bcrypt.hash(password, 10);

  // New accounts must verify their email before logging in.
  const createdUser = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    isEmailVerified: false,
  });

  return createdUser;
}

export async function authenticateUser(
  email: string,
  password: string
) {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({
    email: normalizedEmail,
  });

  if (!user) {
    return { status: "missing" as const };
  }

  const passwordMatches = await bcrypt.compare(
    password,
    user.password
  );

  if (!passwordMatches) {
    return { status: "invalid-password" as const };
  }

  // Reject accounts that have not verified their email.
  if (user.isEmailVerified !== true) {
    return { status: "email-not-verified" as const };
  }

  return {
    status: "authenticated" as const,
    user,
  };
}
