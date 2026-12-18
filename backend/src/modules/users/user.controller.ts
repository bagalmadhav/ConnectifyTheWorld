
import { Request, Response } from "express";
import { z } from "zod";

import {
  findUserByEmail,
  getUserDetails,
  searchUsers,
  updateUserProfile,
  changeUserPassword,
} from "./user.service";

import { revokeUserSockets } from "../../websocket/ws";
import { environment } from "../../config/environment";

const findUserSchema = z.object({
  email: z.string().trim().email("Invalid email format"),
});

const searchUsersSchema = z.object({
  query: z.string()
    .trim()
    .min(2, "Search query must contain at least 2 characters")
    .max(100, "Search query is too long"),
});

const updateProfileSchema = z.object({
  name: z.string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(50, "Name cannot exceed 50 characters"),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string()
    .min(8, "New password must contain at least 8 characters")
    .max(128, "New password is too long"),
});

// Get authenticated user details.
export async function getDetails(req: Request, res: Response) {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const user = await getUserDetails(userId);

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("Error fetching user details:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve user details",
    });
  }
}

// Find a user by email.
export async function findUser(req: Request, res: Response) {
  try {
    const { email } = findUserSchema.parse(req.body);
    const user = await findUserByEmail(email);

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        message: error.issues[0]?.message || "Invalid request data",
      });
      return;
    }

    console.error("Error finding user:", error);

    res.status(500).json({
      success: false,
      message: "Unable to find user",
    });
  }
}

// Search users globally.
export async function globalUserSearch(req: Request, res: Response) {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const { query } = searchUsersSchema.parse(req.query);
    const users = await searchUsers(query, userId);

    res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        message: error.issues[0]?.message || "Invalid search query",
      });
      return;
    }

    console.error("Global user search error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to search users",
    });
  }
}

// Update profile name.
export async function updateProfile(req: Request, res: Response) {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const { name } = updateProfileSchema.parse(req.body);
    const user = await updateUserProfile(userId, name);

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        message: error.issues[0]?.message || "Invalid profile data",
      });
      return;
    }

    console.error("Profile update error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update profile",
    });
  }
}

// Change account password and revoke existing sessions.
export async function updatePassword(req: Request, res: Response) {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const { currentPassword, newPassword } =
      changePasswordSchema.parse(req.body);

    if (currentPassword === newPassword) {
      res.status(400).json({
        success: false,
        message: "New password must differ from current password",
      });
      return;
    }

    const result = await changeUserPassword(
      userId,
      currentPassword,
      newPassword
    );

    if (result.status === "not-found") {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
      return;
    }

    if (result.status === "invalid-password") {
      res.status(400).json({
        success: false,
        message: "Current password is incorrect",
      });
      return;
    }

    if (result.status === "conflict") {
      res.status(409).json({
        success: false,
        message: "Password was changed by another request. Please try again.",
      });
      return;
    }

    // Disconnect all active WebSocket sessions for this user.
    revokeUserSockets(userId);

    // Clear the current browser's authentication cookie.
    res.clearCookie("token", {
      httpOnly: true,
      secure: environment.isProduction,
      sameSite: environment.isProduction ? "none" : "lax",
      path: "/",
    });

    res.status(200).json({
      success: true,
      message: "Password changed successfully. Please log in again.",
      sessionRevoked: true,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        message: error.issues[0]?.message || "Invalid password data",
      });
      return;
    }

    console.error("Password change error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to change password",
    });
  }
}
