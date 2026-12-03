
import mongoose from "mongoose";
import dns from "node:dns";
import dotenv from "dotenv";
import { MONGO } from "./config/config.js";
import User from "./model/User.js";

dotenv.config({ path: "./backend/.env" });

// Google DNS
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const createAdmin = async () => {
  try {
    await mongoose.connect(MONGO);

    console.log("MongoDB Connected Successfully");

    const existingAdmin = await User.findOne({ role: "admin" });

    if (existingAdmin) {
      console.log("Admin account already exists.");
      return;
    }

    const admin = await User.create({
      name: process.env.ADMIN_NAME,
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
      role: "admin",
    });

    console.log("Admin account created successfully!");
    console.log("Email:", admin.email);
    console.log("Password: Hidden");

  } catch (error) {
    console.error("Admin creation failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();
