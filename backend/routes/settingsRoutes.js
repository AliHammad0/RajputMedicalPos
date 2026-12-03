
import express from "express";

import {
  getSettings,
  updateSettings,
} from "../contoller/settingsController.js";

const settingsRoutes = express.Router();

settingsRoutes.get("/", getSettings);
settingsRoutes.put("/", updateSettings);

export default settingsRoutes;
