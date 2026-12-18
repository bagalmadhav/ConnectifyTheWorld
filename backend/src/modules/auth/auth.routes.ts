
import express from "express";

import {
  login,
  register,
  logout,
} from "./auth.controller";

import {
  verifyEmailController,
  resendVerificationEmailController,
} from "./email-verification.controller";

const router = express.Router();

// User registration
router.post("/register", register);

// User login
router.post("/login", login);

// User logout
router.post("/logout", logout);

// Email verification
router.post("/verify-email", verifyEmailController);

// Resend email verification
router.post(
  "/resend-verification",
  resendVerificationEmailController
);

export default router;
