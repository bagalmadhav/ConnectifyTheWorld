
import { createHash, randomBytes } from "crypto";
import User from "../../config/database";
import { sendEmail } from "../../services/email.service";

const VERIFICATION_EXPIRY_HOURS = 24;
const RESEND_COOLDOWN_SECONDS = 60;

function hashToken(token: string): string {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

function generateToken(): string {
  return randomBytes(32).toString("hex");
}

function getExpiryDate(): Date {
  return new Date(
    Date.now() + VERIFICATION_EXPIRY_HOURS * 60 * 60 * 1000
  );
}

function getFrontendUrl(): string {
  const frontendUrl =
    process.env.FRONTEND_URL || "http://localhost:5173";

  const parsedUrl = new URL(frontendUrl);

  if (
    process.env.NODE_ENV === "production" &&
    parsedUrl.protocol !== "https:"
  ) {
    throw new Error("FRONTEND_URL must use HTTPS in production");
  }

  return parsedUrl.origin;
}

function buildVerificationUrl(token: string): string {
  const verificationUrl = new URL(
    "/verify-email",
    getFrontendUrl()
  );

  verificationUrl.searchParams.set("token", token);

  return verificationUrl.toString();
}

async function deliverVerificationEmail(
  email: string,
  token: string
): Promise<void> {
  const verificationUrl = buildVerificationUrl(token);

  await sendEmail(
    email,
    "Verify your Connectify The World email address",
    `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2>Welcome to Connectify The World!</h2>

        <p>Please verify your email address.</p>

        <p>
          <a
            href="${verificationUrl}"
            style="
              display: inline-block;
              padding: 12px 20px;
              background-color: #2563eb;
              color: white;
              text-decoration: none;
              border-radius: 6px;
            "
          >
            Verify Email Address
          </a>
        </p>

        <p>This link expires in 24 hours.</p>

        <p>If you did not create this account, ignore this email.</p>

        <p>Connectify The World Team</p>
      </div>
    `
  );
}

// Initial verification email.
export async function sendVerificationEmail(
  userId: string,
  email: string
): Promise<void> {
  const token = generateToken();
  const tokenHash = hashToken(token);
  const now = new Date();

  const updatedUser = await User.findOneAndUpdate(
    {
      _id: userId,
      email: email.trim().toLowerCase(),
      isEmailVerified: false,
    },
    {
      $set: {
        emailVerificationTokenHash: tokenHash,
        emailVerificationExpiresAt: getExpiryDate(),
        emailVerificationLastSentAt: now,
      },
    },
    {
      returnDocument: "after",
    }
  );

  if (!updatedUser) {
    throw new Error("Unverified user not found");
  }

  await deliverVerificationEmail(email, token);
}

// Resend verification email with a server-side cooldown.
export async function resendVerificationEmail(
  email: string
): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();

  const now = new Date();

  const cooldownThreshold = new Date(
    now.getTime() - RESEND_COOLDOWN_SECONDS * 1000
  );

  const token = generateToken();
  const tokenHash = hashToken(token);

  // Atomic update: only unverified users whose cooldown has elapsed
  // can receive a new verification token.
  const updatedUser = await User.findOneAndUpdate(
    {
      email: normalizedEmail,
      isEmailVerified: false,
      $or: [
        {
          emailVerificationLastSentAt: {
            $exists: false,
          },
        },
        {
          emailVerificationLastSentAt: {
            $lte: cooldownThreshold,
          },
        },
      ],
    },
    {
      $set: {
        emailVerificationTokenHash: tokenHash,
        emailVerificationExpiresAt: getExpiryDate(),
        emailVerificationLastSentAt: now,
      },
    },
    {
      returnDocument: "after",
    }
  ).select("+emailVerificationTokenHash");

  if (!updatedUser) {
    // Do not reveal whether the account exists, is verified,
    // or is currently within its resend cooldown.
    return;
  }

  // The previous token has already been invalidated at this point.
  await deliverVerificationEmail(updatedUser.email, token);
}

// Verify email using the one-time token.
export async function verifyEmailToken(
  token: string
): Promise<boolean> {
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return false;
  }

  const tokenHash = hashToken(token);

  // Atomically verify the account and consume the token.
  const verifiedUser = await User.findOneAndUpdate(
    {
      emailVerificationTokenHash: tokenHash,
      emailVerificationExpiresAt: {
        $gt: new Date(),
      },
      isEmailVerified: false,
    },
    {
      $set: {
        isEmailVerified: true,
      },
      $unset: {
        emailVerificationTokenHash: 1,
        emailVerificationExpiresAt: 1,
        emailVerificationLastSentAt: 1,
      },
    },
    {
      returnDocument: "after",
    }
  );

  return verifiedUser !== null;
}
