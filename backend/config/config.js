
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load backend .env file
dotenv.config({
  path: path.resolve(__dirname, "../.env"),
});

// ============================================
// DATABASE CONFIGURATION
// ============================================

export const MONGO = process.env.MONGO_URI;

// ============================================
// SECURITY CONFIGURATION
// ============================================

export const SECRET_KEYS = process.env.SECRET_KEYS;
export const JWT_SECRET = process.env.JWT_SECRET;
export const REFRESH_SECRET_KEYS = process.env.REFRESH_SECRET_KEYS;

// ============================================
// SERVER CONFIGURATION
// ============================================

export const PORT = process.env.PORT || 8080;

// ============================================
// ADMIN ACCOUNT CONFIGURATION
// ============================================

export const ADMIN_NAME = process.env.ADMIN_NAME;
export const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

// ============================================
// STAFF ACCOUNT CONFIGURATION
// ============================================

export const STAFF_NAME = process.env.STAFF_NAME;
export const STAFF_EMAIL = process.env.STAFF_EMAIL;
export const STAFF_PASSWORD = process.env.STAFF_PASSWORD;

// ============================================
// REQUIRED ENVIRONMENT VARIABLES
// ============================================

const requiredVariables = [
  "MONGO_URI",
  "SECRET_KEYS",
  "JWT_SECRET",
  "REFRESH_SECRET_KEYS",
];

const missingVariables = requiredVariables.filter(
  (key) => !process.env[key]
);

if (missingVariables.length > 0) {
  throw new Error(
    `Missing environment variables: ${missingVariables.join(", ")}`
  );
}
