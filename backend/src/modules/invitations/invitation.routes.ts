
import express from "express";
import jwtMiddleware from "../../middleware/jwtMiddleware";

import {
  createInvitationController,
  validateInvitationController,
} from "./invitation.controller";

const router = express.Router();

// Create invitation - authenticated users only.
router.post(
  "/",
  jwtMiddleware,
  createInvitationController
);

// Validate invitation - public endpoint.
router.get(
  "/validate/:token",
  validateInvitationController
);

export default router;
