
import { Request, Response } from "express";
import z from "zod";

import { createToken } from "../../utils/jwt";
import { environment } from "../../config/environment";
import { authenticateUser, registerUser } from "./auth.service";
import { sendVerificationEmail } from "./email-verification.service";

const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  email: z.string().trim().email("Invalid email format"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const loginSchema = z.object({
  email: z.string().trim().email("Invalid email format"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const cookieOptions = {
  httpOnly: true,
  secure: environment.isProduction,
  sameSite: environment.isProduction ? "none" as const : "lax" as const,
  maxAge: 24 * 60 * 60 * 1000,
  path: "/",
};

export async function register(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { name, email, password } = registerSchema.parse(req.body);

    const createdUser = await registerUser(name, email, password);

    if (!createdUser) {
      res.status(409).json({
        success: false,
        message: "User with this email already exists",
      });
      return;
    }

    try {
      await sendVerificationEmail(
        createdUser._id.toString(),
        createdUser.email
      );
    } catch (emailError) {
      console.error("Verification email error:", emailError);

      res.status(503).json({
        success: false,
        accountCreated: true,
        message:
          "Your account was created, but the verification email could not be sent. Please request a new verification email.",
      });
      return;
    }

    res.status(201).json({
      success: true,
      message:
        "Account created successfully. Please check your email to verify your account.",
      emailVerificationRequired: true,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        message: error.issues[0]?.message || "Invalid registration data",
      });
      return;
    }

    console.error("Registration error:", error);

    res.status(500).json({
      success: false,
      message: "Server error during registration",
    });
  }
}

export async function login(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const result = await authenticateUser(email, password);

    if (
      result.status === "missing" ||
      result.status === "invalid-password"
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
      return;
    }

    if (result.status === "email-not-verified") {
      res.status(403).json({
        success: false,
        emailVerificationRequired: true,
        message: "Please verify your email address before logging in.",
      });
      return;
    }

    const token = createToken(
      result.user._id.toString(),
      result.user.tokenVersion ?? 0
    );

    res.cookie("token", token, cookieOptions);

    res.status(200).json({
      success: true,
      message: "Login successful",
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        message: error.issues[0]?.message || "Invalid login data",
      });
      return;
    }

    console.error("Login error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
}

export function logout(
  _req: Request,
  res: Response
): void {
  res.clearCookie("token", {
    httpOnly: true,
    secure: environment.isProduction,
    sameSite: environment.isProduction ? "none" : "lax",
    path: "/",
  });

  res.status(200).json({
    success: true,
    message: "Logout successful",
  });
}
