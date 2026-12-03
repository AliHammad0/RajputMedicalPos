import express from "express";

import {
  addSupplier,
  getSuppliers,
  getSupplierById,
  updateSupplier,
  deleteSupplier,
} from "../contoller/supplierController.js";

const supplierRoutes = express.Router();

supplierRoutes.post("/", addSupplier);
supplierRoutes.get("/", getSuppliers);
supplierRoutes.get("/:id", getSupplierById);
supplierRoutes.put("/:id", updateSupplier);
supplierRoutes.delete("/:id", deleteSupplier);

export default supplierRoutes;
