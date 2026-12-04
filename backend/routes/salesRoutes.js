
import express from "express";

import {
  createSale,
  getAllSales,
  getSaleById,
  getMonthlySalesReport,
  deleteSale,
  refundSale,
} from "../contoller/salesController.js";

const salesRoutes = express.Router();

// ============================================
// CREATE NEW SALE
// ============================================

salesRoutes.post("/", createSale);
// Refund route
salesRoutes.post("/:id/refund", refundSale);

// ============================================
// GET ALL SALES / SEARCH / DATE FILTER
// ============================================

salesRoutes.get("/", getAllSales);

// ============================================
// MONTHLY SALES REPORT
// ============================================

salesRoutes.get("/monthly-report", getMonthlySalesReport);

// ============================================
// GET SINGLE SALE / RECEIPT
// ============================================

salesRoutes.get("/:id", getSaleById);

// ============================================
// DELETE SALE
// ============================================

salesRoutes.delete("/:id", deleteSale);

export default salesRoutes;
