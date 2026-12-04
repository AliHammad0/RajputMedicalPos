
import express from "express";

import {
  login,
  createStaff,
} from "../contoller/authController.js";

import {
  protect,
  adminOnly,
} from "../middleware/authMiddleware.js";

const authRoutes = express.Router();

// Login - Admin aur Staff
authRoutes.post("/login", login);

// Only Admin can create Staff accounts
authRoutes.post("/create-staff", protect, adminOnly, createStaff);

export default authRoutes;
