
import express from "express";

import jwtMiddleware from "../../middleware/jwtMiddleware";

import {
  findUser,
  getDetails,
  globalUserSearch,
  updateProfile,
  updatePassword,
} from "./user.controller";

const router = express.Router();

// Get logged-in user details.
router.get("/getuserdetails", jwtMiddleware, getDetails);

// Existing exact-email search.
router.post("/finduser", jwtMiddleware, findUser);

// Global search by name or email.
router.get("/users/search", jwtMiddleware, globalUserSearch);

// Update logged-in user's profile.
router.patch("/profile", jwtMiddleware, updateProfile);

// Change logged-in user's password.
router.patch("/settings/password", jwtMiddleware, updatePassword);

export default router;
