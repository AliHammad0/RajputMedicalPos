
import express from "express";

import {
  getNotifications,
  getUnreadNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  deleteAllNotifications,
} from "../contoller/notificationController.js";

const notificationRoutes = express.Router();

// Get all notifications
notificationRoutes.get("/", getNotifications);

// Get unread notifications
notificationRoutes.get("/unread", getUnreadNotifications);

// Mark all as read
notificationRoutes.patch("/read-all", markAllAsRead);

// Mark one as read
notificationRoutes.patch("/:id/read", markAsRead);

// Delete all notifications
notificationRoutes.delete("/", deleteAllNotifications);

// Delete one notification
notificationRoutes.delete("/:id", deleteNotification);

export default notificationRoutes;
