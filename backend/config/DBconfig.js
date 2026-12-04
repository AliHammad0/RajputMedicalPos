
import mongoose from "mongoose";
import dns from "node:dns";
import { MONGO } from "./config.js";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

let connectionPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!MONGO) {
    throw new Error("MONGO_URI is missing");
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(MONGO)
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
