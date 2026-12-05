
import mongoose from "mongoose";
import dns from "node:dns";

import { MONGO } from "./config/config.js";
import {
  ADMIN_NAME,
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  STAFF_NAME,
  STAFF_EMAIL,
  STAFF_PASSWORD,
} from "./config/config.js";

import User from "./model/User.js";

// Google DNS
dns.setServers(["8.8.8.8", "8.8.4.4"]);

// ============================================
// CREATE / CHECK ADMIN
// ============================================

const createAdmin = async () => {
  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error("Admin environment variables are missing.");
  }

  const existingAdmin = await User.findOne({
    role: "admin",
  });

  if (existingAdmin) {
    console.log("Admin account already exists.");
    console.log("Admin Email:", existingAdmin.email);
    return;
  }

  const admin = await User.create({
    name: ADMIN_NAME,
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    role: "admin",
  });

  console.log("Admin account created successfully!");
  console.log("Admin Email:", admin.email);
};

// ============================================
// CREATE / UPDATE STAFF
// ============================================

const createOrUpdateStaff = async () => {
  if (!STAFF_NAME || !STAFF_EMAIL || !STAFF_PASSWORD) {
    console.log("Staff environment variables missing. Skipping Staff.");
    return;
  }

  if (STAFF_PASSWORD.length < 6) {
    throw new Error("Staff password must contain at least 6 characters.");
  }

  const normalizedEmail = STAFF_EMAIL.toLowerCase().trim();

  const existingStaff = await User.findOne({
    email: normalizedEmail,
  });

  if (existingStaff) {
    // Never change an existing Admin into Staff
    if (existingStaff.role !== "staff") {
      throw new Error(
        "This email already belongs to an Admin account."
      );
    }

    existingStaff.name = STAFF_NAME;
    existingStaff.password = STAFF_PASSWORD;

    await existingStaff.save();

    console.log("Staff account updated successfully!");
    console.log("Staff Email:", existingStaff.email);
    return;
  }

  const staff = await User.create({
    name: STAFF_NAME,
    email: normalizedEmail,
    password: STAFF_PASSWORD,
    role: "staff",
  });

  console.log("Staff account created successfully!");
  console.log("Staff Email:", staff.email);
};

// ============================================
// MAIN FUNCTION
// ============================================

const setupAccounts = async () => {
  try {
    await mongoose.connect(MONGO);

    console.log("MongoDB Connected Successfully");

    await createAdmin();
    await createOrUpdateStaff();

    console.log("Account setup completed successfully!");
  } catch (error) {
    console.error("Account setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB Disconnected");
  }
};

setupAccounts();
