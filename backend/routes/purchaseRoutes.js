
import express from "express";

import {
  addPurchase,
  getPurchases,
  getSupplierPurchaseHistory,
  getSupplierPurchaseSummary,
  updatePurchasePayment,
  getPurchaseById,
  deletePurchase,
} from "../contoller/purchaseController.js";

import {
  addSupplierPayment,
  getPurchasePaymentHistory,
  getSupplierPaymentHistory,
} from "../contoller/supplierPaymentController.js";

const purchaseRoutes = express.Router();

// ============================================
// PURCHASE ROUTES
// ============================================

purchaseRoutes.post("/", addPurchase);

purchaseRoutes.get("/", getPurchases);

purchaseRoutes.get(
  "/supplier-summary",
  getSupplierPurchaseSummary
);

purchaseRoutes.get(
  "/supplier/:supplierId/payments",
  getSupplierPaymentHistory
);

purchaseRoutes.get(
  "/supplier/:supplierId",
  getSupplierPurchaseHistory
);

// ============================================
// SUPPLIER PAYMENT ROUTES
// ============================================

purchaseRoutes.post("/:id/payments", addSupplierPayment);

purchaseRoutes.get("/:id/payments", getPurchasePaymentHistory);

// ============================================
// SINGLE PURCHASE
// ============================================

purchaseRoutes.get("/:id", getPurchaseById);

// ============================================
// UPDATE PURCHASE PAYMENT
// ============================================

purchaseRoutes.patch("/:id/payment", updatePurchasePayment);

// ============================================
// DELETE PURCHASE
// ============================================

purchaseRoutes.delete("/:id", deletePurchase);

export default purchaseRoutes;
