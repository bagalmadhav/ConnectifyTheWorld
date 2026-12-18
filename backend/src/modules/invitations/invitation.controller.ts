
import { Request, Response } from "express";
import { z } from "zod";
import {
  createInvitation,
  findInvitationByToken,
} from "./invitation.service";

const createInvitationSchema = z
  .object({
    method: z.enum(["email", "link"]),
    email: z.string().trim().email().optional(),
  })
  .superRefine((data, context) => {
    if (data.method === "email" && !data.email) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Email address is required for email invitations",
        path: ["email"],
      });
    }
  });

const validateInvitationSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/i, "Invalid invitation token"),
});

// Create an invitation.
export async function createInvitationController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const invitedBy = req.user?.id;

    if (!invitedBy) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const data = createInvitationSchema.parse(req.body);

    const result = await createInvitation(
      invitedBy,
      data.method,
      data.email
    );

    res.status(201).json({
      success: true,
      message: "Invitation created successfully",
      invitation: {
        id: result.invitation._id,
        method: result.invitation.method,
        email: result.invitation.email,
        expiresAt: result.invitation.expiresAt,
      },
      token: result.token,
      invitePath: `/invite/${result.token}`,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        message: error.issues[0]?.message || "Invalid invitation data",
      });
      return;
    }

    console.error("Invitation creation error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create invitation",
    });
  }
}

// Check whether an invitation token is valid.
export async function validateInvitationController(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { token } = validateInvitationSchema.parse(req.params);

    const invitation = await findInvitationByToken(token);

    if (!invitation) {
      res.status(404).json({
        success: false,
        message: "Invitation is invalid, expired, or already used",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Invitation is valid",
      invitation: {
        method: invitation.method,
        email: invitation.email,
        expiresAt: invitation.expiresAt,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        success: false,
        message: "Invalid invitation token",
      });
      return;
    }

    console.error("Invitation validation error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to validate invitation",
    });
  }
}
