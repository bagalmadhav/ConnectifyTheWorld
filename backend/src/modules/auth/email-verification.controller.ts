
import { Request, Response } from "express";
import { z } from "zod";

import {
  verifyEmailToken,
  resendVerificationEmail,
} from "./email-verification.service";

const verificationSchema = z.object({
  token: z.string().regex(
    /^[a-f0-9]{64}$/i,
    "Invalid verification token"
  ),
});

const resendVerificationSchema = z.object({
  email: z.string().trim().email("Invalid email address"),
});

// Verify email using the one-time token.
export async function verifyEmailController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { token } = verificationSchema.parse(req.body);

    const verified = await verifyEmailToken(token);

    if (!verified) {
      res.status(400).json({
        success: false,
        message:
          "Verification link is invalid, expired, or already used.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Email address verified successfully.",
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        message: error.issues[0]?.message || "Invalid verification token",
      });
      return;
    }

    console.error("Email verification error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to verify email address.",
    });
  }
}

// Resend verification email.
export async function resendVerificationEmailController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { email } = resendVerificationSchema.parse(req.body);

    await resendVerificationEmail(email);

    // Generic response prevents account enumeration.
    res.status(200).json({
      success: true,
      message:
        "If an unverified account exists for this email, a verification email will be sent when eligible. Please check your inbox.",
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        message: error.issues[0]?.message || "Invalid email address",
      });
      return;
    }

    console.error("Resend verification error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to process your request. Please try again later.",
    });
  }
}
