import mongoose from "mongoose";

import Medicine from "../model/Medicine.js";
import Purchase from "../model/Purchase.js";
import Notification from "../model/Notification.js";

import {
  checkMedicineNotifications,
} from "../services/notificationService.js";

// ============================================
// NOTIFICATION CHECK
// ============================================

const runNotificationCheck = async () => {
  try {
    await checkMedicineNotifications();
  } catch (error) {
    console.error("Notification check failed:", error.message);
  }
};

// ============================================
// GET VALID TABLET PRICE
// ============================================

const getValidPrice = (tabletPrice, price, oldPrice = 0) => {
  const newTabletPrice = Number(tabletPrice);
  const oldFormPrice = Number(price);

  if (Number.isFinite(newTabletPrice) && newTabletPrice > 0) {
    return newTabletPrice;
  }

  if (Number.isFinite(oldFormPrice) && oldFormPrice > 0) {
    return oldFormPrice;
  }

  if (Number(oldPrice) > 0) {
    return Number(oldPrice);
  }

  return 0;
};

// ============================================
// GENERATE OPENING PURCHASE INVOICE
// ============================================

const generateOpeningInvoice = () => {
  return `OPEN-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
};

// ============================================
// GENERATE STOCK ADJUSTMENT INVOICE
// ============================================

const generateAdjustmentInvoice = () => {
  return `ADJ-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
};

// ============================================
// 1. ADD NEW MEDICINE
// ============================================

export const addMedicine = async (req, res) => {
  let createdMedicine = null;

  try {
    const {
      name,
      genericName,
      category,
      manufacturer,
      batchNumber,
      price,
      tabletPrice,
      tabletsPerStrip,
      stripPrice,
      purchasePrice,
      stock,
      minStock,
      expiryDate,
      barcode,
      image,
      description,
      status,
    } = req.body;

    const singleTabletPrice = getValidPrice(tabletPrice, price);

    if (singleTabletPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid medicine price.",
      });
    }

    const openingStock = Math.max(0, Number(stock) || 0);
    const costPerTablet = Math.max(0, Number(purchasePrice) || 0);

    // Create medicine
    createdMedicine = await Medicine.create({
      name,
      genericName,
      category,
      manufacturer,
      batchNumber,
      price: singleTabletPrice,
      tabletPrice: singleTabletPrice,
      tabletsPerStrip,
      stripPrice,
      purchasePrice: costPerTablet,
      stock: openingStock,
      minStock,
      expiryDate,
      barcode,
      image,
      description,
      status,
    });

    // ========================================
    // AUTOMATIC OPENING PURCHASE
    // ========================================

    if (openingStock > 0) {
      const openingTotal = openingStock * costPerTablet;

      await Purchase.create({
        invoice: generateOpeningInvoice(),

        purchaseType: "Opening Stock",

        supplierName: "Opening Stock",

        items: [
          {
            medicine: createdMedicine._id,
            name: createdMedicine.name,
            quantity: openingStock,
            purchasePrice: costPerTablet,
            subtotal: openingTotal,
          },
        ],

        totalItems: openingStock,
        total: openingTotal,

        payment: "Cash",
        paidAmount: openingTotal,
        remainingBalance: 0,
        paymentStatus: "Paid",

        date: new Date(),
        status: "Received",
      });
    }

    await runNotificationCheck();

    return res.status(201).json({
      success: true,
      message:
        openingStock > 0
          ? "Medicine and opening purchase added successfully."
          : "Medicine added successfully.",
      data: createdMedicine,
    });
  } catch (error) {
    // Rollback medicine if opening purchase fails
    if (createdMedicine?._id) {
      try {
        await Medicine.findByIdAndDelete(createdMedicine._id);
      } catch (rollbackError) {
        console.error("Medicine rollback failed:", rollbackError.message);
      }
    }

    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// 2. GET ALL MEDICINES
// ============================================

export const getMedicines = async (req, res) => {
  try {
    const medicines = await Medicine.find().sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      total: medicines.length,
      data: medicines,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// 3. GET SINGLE MEDICINE
// ============================================

export const getMedicineById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid medicine ID",
      });
    }

    const medicine = await Medicine.findById(req.params.id);

    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: "Medicine not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: medicine,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// 4. UPDATE MEDICINE
// AUTOMATIC PURCHASE WHEN STOCK INCREASES
// ============================================

export const updateMedicine = async (req, res) => {
  let createdPurchase = null;

  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid medicine ID",
      });
    }

    const existingMedicine = await Medicine.findById(req.params.id);

    if (!existingMedicine) {
      return res.status(404).json({
        success: false,
        message: "Medicine not found",
      });
    }

    const {
      name,
      genericName,
      category,
      manufacturer,
      batchNumber,
      price,
      tabletPrice,
      tabletsPerStrip,
      stripPrice,
      purchasePrice,
      stock,
      minStock,
      expiryDate,
      barcode,
      image,
      description,
      status,
    } = req.body;

    // ========================================
    // VALIDATE SELLING PRICE
    // ========================================

    const singleTabletPrice = getValidPrice(
      tabletPrice,
      price,
      existingMedicine.tabletPrice || existingMedicine.price
    );

    if (singleTabletPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: "A valid medicine price is required.",
      });
    }

    // ========================================
    // CALCULATE STOCK DIFFERENCE
    // ========================================

    const oldStock = Number(existingMedicine.stock) || 0;

    const newStock =
      stock !== undefined && stock !== null
        ? Number(stock)
        : oldStock;

    if (!Number.isFinite(newStock) || newStock < 0) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid stock quantity.",
      });
    }

    const addedStock = Math.max(0, newStock - oldStock);

    const costPerTablet =
      purchasePrice !== undefined && purchasePrice !== null
        ? Number(purchasePrice)
        : Number(existingMedicine.purchasePrice) || 0;

    if (!Number.isFinite(costPerTablet) || costPerTablet < 0) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid purchase price.",
      });
    }

    // ========================================
    // CREATE PURCHASE ENTRY FOR EXTRA STOCK
    // ========================================

    if (addedStock > 0) {
      if (costPerTablet <= 0) {
        return res.status(400).json({
          success: false,
          message:
            "Purchase price per tablet is required when increasing stock.",
        });
      }

      const purchaseTotal = addedStock * costPerTablet;

      createdPurchase = await Purchase.create({
        invoice: generateAdjustmentInvoice(),

        purchaseType: "Stock Adjustment",

        supplierName: "Stock Adjustment",

        items: [
          {
            medicine: existingMedicine._id,
            name: name || existingMedicine.name,
            quantity: addedStock,
            purchasePrice: costPerTablet,
            subtotal: purchaseTotal,
          },
        ],

        totalItems: addedStock,
        total: purchaseTotal,

        payment: "Cash",
        paidAmount: purchaseTotal,
        remainingBalance: 0,
        paymentStatus: "Paid",

        date: new Date(),
        status: "Received",
      });
    }

    // ========================================
    // UPDATE MEDICINE
    // ========================================

    const medicine = await Medicine.findByIdAndUpdate(
      req.params.id,
      {
        name,
        genericName,
        category,
        manufacturer,
        batchNumber,

        price: singleTabletPrice,
        tabletPrice: singleTabletPrice,

        tabletsPerStrip,
        stripPrice,

        purchasePrice: costPerTablet,
        stock: newStock,

        minStock,
        expiryDate,
        barcode,
        image,
        description,
        status,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!medicine) {
      throw new Error("Medicine could not be updated.");
    }

    await runNotificationCheck();

    return res.status(200).json({
      success: true,

      message:
        addedStock > 0
          ? `${addedStock} tablets added and purchase record created successfully.`
          : "Medicine updated successfully.",

      data: medicine,

      stockAdjustment: {
        previousStock: oldStock,
        currentStock: newStock,
        addedStock,
        purchaseCreated: Boolean(createdPurchase),
        purchaseAmount: createdPurchase
          ? createdPurchase.total
          : 0,
      },
    });
  } catch (error) {
    // Rollback purchase if medicine update fails
    if (createdPurchase?._id) {
      try {
        await Purchase.findByIdAndDelete(createdPurchase._id);
      } catch (rollbackError) {
        console.error(
          "Purchase rollback failed:",
          rollbackError.message
        );
      }
    }

    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// 5. DELETE MEDICINE
// ============================================

export const deleteMedicine = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid medicine ID",
      });
    }

    const medicine = await Medicine.findByIdAndDelete(req.params.id);

    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: "Medicine not found",
      });
    }

    await Notification.deleteMany({
      medicine: medicine._id,
    });

    return res.status(200).json({
      success: true,
      message: "Medicine deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};