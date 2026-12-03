
import express from "express";

import {
  addMedicine,
  getMedicines,
  getMedicineById,
  updateMedicine,
  deleteMedicine,
} from "../contoller/medicineController.js";

const medicineRoutes = express.Router();

// Add Medicine
medicineRoutes.post("/", addMedicine);

// Get All Medicines
medicineRoutes.get("/", getMedicines);

// Get Single Medicine
medicineRoutes.get("/:id", getMedicineById);

// Update Medicine
medicineRoutes.put("/:id", updateMedicine);

// Delete Medicine
medicineRoutes.delete("/:id", deleteMedicine);

export default medicineRoutes;
