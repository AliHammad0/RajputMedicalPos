
import mongoose from "mongoose";
import dns from "node:dns";
import { MONGO } from "./config.js";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

let connectionPromise = null;

const connectDB = async () => {
  if (!MONGO) {
    throw new Error("MONGO_URI is missing in Vercel Environment Variables");
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(MONGO, {
      serverSelectionTimeoutMS: 15000,
      connectTimeoutMS: 15000,
    })
    .then(() => {
      console.log("MongoDB Connected Successfully");
      return mongoose.connection;
    })
    .catch((error) => {
      connectionPromise = null;
      console.error("MongoDB Connection Error:", error.message);
      throw error;
    });
  }

  return connectionPromise;
};

export default connectDB;
