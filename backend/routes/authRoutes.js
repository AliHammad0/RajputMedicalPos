
import express from "express";

import {
  login,
  createStaff,
} from "../contoller/authController.js";

import {
  protect,
  adminOnly,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Login - Admin aur Staff
router.post("/login", login);

// Only Admin can create Staff accounts
router.post("/create-staff", protect, adminOnly, createStaff);

export default router;
