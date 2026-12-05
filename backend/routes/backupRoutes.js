
import express from "express";
import connectDB from "../config/DBconfig.js";
import {
  protect,
  adminOnly,
} from "../middleware/authMiddleware.js";

const backupRoutes = express.Router();

// ============================================
// CREATE COMPLETE DATABASE BACKUP
// GET /api/backup/export
// ============================================

backupRoutes.get("/export", protect, adminOnly, async (req, res) => {
  try {
    await connectDB();

    const db = req.app.locals.db || (await import("mongoose")).default.connection.db;

    const collectionsList = await db.listCollections().toArray();

    const collections = {};

    for (const item of collectionsList) {
      if (item.name.startsWith("system.")) continue;

      const documents = await db
        .collection(item.name)
        .find({})
        .toArray();

      collections[item.name] = documents;
    }

    const backup = {
      app: "MediPOS",
      version: 1,
      createdAt: new Date().toISOString(),
      collections,
    };

    const fileName = `medipos-backup-${new Date()
      .toISOString()
      .replace(/[:.]/g, "-")}.json`;

    res.setHeader("Content-Type", "application/json");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${fileName}"`
    );

    return res.status(200).json(backup);
  } catch (error) {
    console.error("Backup Error:", error);

    return res.status(500).json({
      success: false,
      message: "Database backup failed.",
    });
  }
});

// ============================================
// RESTORE DATABASE BACKUP
// POST /api/backup/restore
// ============================================

backupRoutes.post("/restore", protect, adminOnly, async (req, res) => {
  try {
    await connectDB();

    const mongoose = (await import("mongoose")).default;
    const db = mongoose.connection.db;

    const backup = req.body;

    if (
      backup?.app !== "MediPOS" ||
      backup?.version !== 1 ||
      !backup?.collections ||
      typeof backup.collections !== "object" ||
      Array.isArray(backup.collections)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid MediPOS backup file.",
      });
    }

    const collectionNames = Object.keys(backup.collections);

    if (!collectionNames.length) {
      return res.status(400).json({
        success: false,
        message: "Backup contains no collections.",
      });
    }

    for (const name of collectionNames) {
      if (
        typeof name !== "string" ||
        name.startsWith("system.") ||
        !Array.isArray(backup.collections[name])
      ) {
        return res.status(400).json({
          success: false,
          message: "Backup contains invalid collection data.",
        });
      }
    }

    // Safety backup before restoring
    const safetyBackup = {};

    const currentCollections = await db.listCollections().toArray();

    for (const item of currentCollections) {
      if (item.name.startsWith("system.")) continue;

      safetyBackup[item.name] = await db
        .collection(item.name)
        .find({})
        .toArray();
    }

    try {
      // Restore each collection
      for (const name of collectionNames) {
        const collection = db.collection(name);
        const documents = backup.collections[name];

        await collection.deleteMany({});

        if (documents.length) {
          await collection.insertMany(documents, {
            ordered: true,
          });
        }
      }
    } catch (restoreError) {
      console.error("Restore failed. Attempting rollback...");

      // Restore previous database data
      for (const [name, documents] of Object.entries(safetyBackup)) {
        try {
          const collection = db.collection(name);

          await collection.deleteMany({});

          if (documents.length) {
            await collection.insertMany(documents, {
              ordered: true,
            });
          }
        } catch (rollbackError) {
          console.error(
            `Rollback failed for ${name}:`,
            rollbackError.message
          );
        }
      }

      throw restoreError;
    }

    return res.status(200).json({
      success: true,
      message: "Database restored successfully.",
      restoredCollections: collectionNames.length,
    });
  } catch (error) {
    console.error("Restore Error:", error);

    return res.status(500).json({
      success: false,
      message: "Database restore failed. Check server logs.",
    });
  }
});

export default backupRoutes;
