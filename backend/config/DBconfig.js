
import mongoose from "mongoose";
import dns from "node:dns";
import { MONGO } from "./config.js";

// Google DNS
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const connectDB = async () => {
  try {
    if (!MONGO) {
      throw new Error("MONGO_URI is missing in .env");
    }

    await mongoose.connect(MONGO);

    console.log("MongoDB Connected Successfully");
  } catch (error) {
    console.error("MongoDB Connection Error:", error.message);
    process.exit(1);
  }
};

export default connectDB;
