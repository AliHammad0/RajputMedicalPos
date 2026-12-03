
import mongoose from "mongoose";
import Purchase from "../model/Purchase.js";
import Medicine from "../model/Medicine.js";
import Supplier from "../model/Supplier.js";
import Notification from "../model/Notification.js";
import Settings from "../model/Settings.js";
import { checkMedicineNotifications } from "../services/notificationService.js";

// ============================================
// PAYMENT STATUS HELPER
// ============================================

const getPaymentStatus = (total, paidAmount) => {
  if (paidAmount <= 0) return "Unpaid";
  if (paidAmount >= total) return "Paid";
  return "Partial";
};

// ============================================
// ADD PURCHASE
// ============================================

export const addPurchase = async (req, res) => {
  try {
    const { supplier, items, payment, paidAmount, date } = req.body;

    // Validate supplier
    if (!supplier || !mongoose.Types.ObjectId.isValid(supplier)) {
      return res.status(400).json({
        success: false,
        message: "Valid supplier is required",
      });
    }

    // Validate items
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one medicine is required",
      });
    }

    const supplierData = await Supplier.findById(supplier);

    if (!supplierData) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found",
      });
    }

    const paymentMethod = payment || "Cash";

    if (!["Cash", "Credit", "Bank"].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method",
      });
    }

    let total = 0;
    let totalItems = 0;

    const purchaseItems = [];
    const medicineUpdates = new Map();

    // Validate and prepare purchase items
    for (const item of items) {
      const { medicine, quantity, purchasePrice } = item;

      const qty = Number(quantity);
      const cost = Number(purchasePrice);

      if (
        !medicine ||
        !mongoose.Types.ObjectId.isValid(medicine) ||
        !Number.isInteger(qty) ||
        qty < 1 ||
        !Number.isFinite(cost) ||
        cost < 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid medicine, quantity or purchase price",
        });
      }

      const medicineData = await Medicine.findById(medicine);

      if (!medicineData) {
        return res.status(404).json({
          success: false,
          message: "Medicine not found",
        });
      }

      const subtotal = qty * cost;

      total += subtotal;
      totalItems += qty;

      purchaseItems.push({
        medicine: medicineData._id,
        name: medicineData.name,
        quantity: qty,
        purchasePrice: cost,
        subtotal,
      });

      // Group duplicate medicine entries
      const medicineId = String(medicineData._id);

      if (!medicineUpdates.has(medicineId)) {
        medicineUpdates.set(medicineId, {
          medicine: medicineData,
          quantity: 0,
          totalCost: 0,
        });
      }

      const update = medicineUpdates.get(medicineId);

      update.quantity += qty;
      update.totalCost += subtotal;
    }

    // ========================================
    // PAYMENT CALCULATION
    // ========================================

    // Cash/Bank = fully paid by default
    // Credit = unpaid by default

    const paid =
      paidAmount === undefined || paidAmount === ""
        ? paymentMethod === "Credit"
          ? 0
          : total
        : Number(paidAmount);

    if (
      !Number.isFinite(paid) ||
      paid < 0 ||
      paid > total
    ) {
      return res.status(400).json({
        success: false,
        message: "Paid amount must be between 0 and total purchase amount",
      });
    }

    const remaining = total - paid;

    // ========================================
    // CREATE PURCHASE
    // ========================================

    const purchase = await Purchase.create({
      invoice: `PUR-${Date.now()}`,
      supplier: supplierData._id,
      supplierName: supplierData.name,
      items: purchaseItems,
      totalItems,
      total,
      payment: paymentMethod,
      paidAmount: paid,
      remainingBalance: remaining,
      paymentStatus: getPaymentStatus(total, paid),
      date: date || new Date().toLocaleDateString("en-CA"),
      status: "Received",
    });

    // ========================================
    // UPDATE MEDICINE STOCK
    // AND WEIGHTED AVERAGE PURCHASE PRICE
    // ========================================

    for (const update of medicineUpdates.values()) {
      const medicineData = update.medicine;

      const oldStock = Number(medicineData.stock || 0);
      const oldPurchasePrice = Number(
        medicineData.purchasePrice || 0
      );

      const incomingQuantity = update.quantity;

      const incomingCost = update.totalCost;

      const newStock = oldStock + incomingQuantity;

      const newAveragePurchasePrice =
        newStock > 0
          ? oldStock > 0 && oldPurchasePrice > 0
            ? (
                oldStock * oldPurchasePrice +
                incomingCost
              ) / newStock
            : incomingCost / incomingQuantity
          : 0;

      await Medicine.findByIdAndUpdate(
        medicineData._id,
        {
          $set: {
            stock: newStock,
            purchasePrice: Number(
              newAveragePurchasePrice.toFixed(2)
            ),
          },
        },
        { runValidators: true }
      );
    }

    // ========================================
    // PURCHASE NOTIFICATION
    // ========================================

    try {
      const settings = await Settings.findOne();

      if (settings?.purchase !== false) {
        await Notification.create({
          title: "New Purchase Recorded",
          message: `Purchase ${purchase.invoice} from ${supplierData.name} recorded. Total: Rs. ${total}`,
          type: "New Purchase",
          purchase: purchase._id,
        });
      }
    } catch (notificationError) {
      console.error(
        "Purchase notification error:",
        notificationError.message
      );
    }

    // ========================================
    // CHECK STOCK AND EXPIRY NOTIFICATIONS
    // ========================================

    try {
      await checkMedicineNotifications();
    } catch (notificationError) {
      console.error(
        "Medicine notification error:",
        notificationError.message
      );
    }

    // ========================================
    // RETURN SAVED PURCHASE
    // ========================================

    const savedPurchase = await Purchase.findById(purchase._id)
      .populate("supplier", "name phone")
      .populate("items.medicine", "name");

    return res.status(201).json({
      success: true,
      message: "Purchase added and stock updated successfully",
      data: savedPurchase,
    });
  } catch (error) {
    console.error("Add purchase error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// GET ALL PURCHASES
// ============================================

export const getPurchases = async (req, res) => {
  try {
    const filter = {};

    if (req.query.supplier) {
      if (!mongoose.Types.ObjectId.isValid(req.query.supplier)) {
        return res.status(400).json({
          success: false,
          message: "Invalid supplier ID",
        });
      }

      filter.supplier = req.query.supplier;
    }

    if (req.query.paymentStatus) {
      filter.paymentStatus = req.query.paymentStatus;
    }

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const purchases = await Purchase.find(filter)
      .populate("supplier", "name phone")
      .populate("items.medicine", "name")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: purchases.length,
      data: purchases,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// GET SUPPLIER-WISE PURCHASE HISTORY
// ============================================

export const getSupplierPurchaseHistory = async (req, res) => {
  try {
    const { supplierId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(supplierId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid supplier ID",
      });
    }

    const supplier = await Supplier.findById(supplierId);

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found",
      });
    }

    const purchases = await Purchase.find({
      supplier: supplierId,
    })
      .populate("items.medicine", "name")
      .sort({ createdAt: -1 });

    const summary = purchases.reduce(
      (result, purchase) => {
        result.totalPurchases += 1;
        result.totalAmount += Number(purchase.total || 0);
        result.paidAmount += Number(purchase.paidAmount || 0);

        result.remainingBalance += Number(
          purchase.remainingBalance ??
            Math.max(
              0,
              Number(purchase.total || 0) -
                Number(purchase.paidAmount || 0)
            )
        );

        return result;
      },
      {
        totalPurchases: 0,
        totalAmount: 0,
        paidAmount: 0,
        remainingBalance: 0,
      }
    );

    return res.status(200).json({
      success: true,
      supplier,
      summary,
      count: purchases.length,
      data: purchases,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// GET ALL SUPPLIERS' PURCHASE SUMMARY
// ============================================

export const getSupplierPurchaseSummary = async (req, res) => {
  try {
    const suppliers = await Supplier.find().sort({ name: 1 });

    const purchases = await Purchase.find();

    const summary = suppliers.map((supplier) => {
      const supplierPurchases = purchases.filter(
        (purchase) =>
          String(purchase.supplier) === String(supplier._id)
      );

      const totals = supplierPurchases.reduce(
        (result, purchase) => {
          const total = Number(purchase.total || 0);
          const paid = Number(purchase.paidAmount || 0);

          result.totalPurchases += 1;
          result.totalAmount += total;
          result.paidAmount += paid;

          result.remainingBalance += Number(
            purchase.remainingBalance ??
              Math.max(0, total - paid)
          );

          return result;
        },
        {
          totalPurchases: 0,
          totalAmount: 0,
          paidAmount: 0,
          remainingBalance: 0,
        }
      );

      return {
        supplier: {
          _id: supplier._id,
          name: supplier.name,
          phone: supplier.phone,
        },
        ...totals,
      };
    });

    return res.status(200).json({
      success: true,
      count: summary.length,
      data: summary,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// UPDATE PURCHASE PAYMENT
// ============================================

export const updatePurchasePayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { paidAmount, payment } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid purchase ID",
      });
    }

    const purchase = await Purchase.findById(id);

    if (!purchase) {
      return res.status(404).json({
        success: false,
        message: "Purchase not found",
      });
    }

    if (purchase.status === "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "Cannot update payment of a cancelled purchase",
      });
    }

    const paid = Number(paidAmount);

    if (
      paidAmount === undefined ||
      paidAmount === "" ||
      !Number.isFinite(paid) ||
      paid < 0 ||
      paid > Number(purchase.total)
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid paid amount",
      });
    }

    if (
      payment &&
      !["Cash", "Credit", "Bank"].includes(payment)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method",
      });
    }

    purchase.paidAmount = paid;

    purchase.remainingBalance =
      Number(purchase.total) - paid;

    purchase.paymentStatus = getPaymentStatus(
      Number(purchase.total),
      paid
    );

    if (payment) {
      purchase.payment = payment;
    }

    await purchase.save();

    const updatedPurchase = await Purchase.findById(id)
      .populate("supplier", "name phone")
      .populate("items.medicine", "name");

    return res.status(200).json({
      success: true,
      message: "Supplier payment updated successfully",
      data: updatedPurchase,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// GET SINGLE PURCHASE
// ============================================

export const getPurchaseById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid purchase ID",
      });
    }

    const purchase = await Purchase.findById(req.params.id)
      .populate("supplier", "name phone")
      .populate("items.medicine", "name");

    if (!purchase) {
      return res.status(404).json({
        success: false,
        message: "Purchase not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: purchase,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// DELETE PURCHASE
// ============================================


export const deletePurchase = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid purchase ID",
      });
    }

    const purchase = await Purchase.findById(id);

    if (!purchase) {
      return res.status(404).json({
        success: false,
        message: "Purchase not found",
      });
    }

    // Opening Stock cannot be deleted
    // because it represents initial inventory.
    if (purchase.purchaseType === "Opening Stock") {
      return res.status(400).json({
        success: false,
        message:
          "Opening Stock entry cannot be deleted. Please manage the medicine stock from Medicines page.",
      });
    }

    if (purchase.status === "Received") {
      // Check all medicines before reversing stock
      for (const item of purchase.items) {
        const medicineData = await Medicine.findById(
          item.medicine
        );

        if (
          !medicineData ||
          Number(medicineData.stock) < Number(item.quantity)
        ) {
          return res.status(400).json({
            success: false,
            message: `Cannot delete purchase. Insufficient stock for ${item.name}`,
          });
        }
      }

      // Reverse stock
      for (const item of purchase.items) {
        await Medicine.findByIdAndUpdate(
          item.medicine,
          {
            $inc: {
              stock: -Number(item.quantity),
            },
          }
        );
      }
    }

    await Purchase.findByIdAndDelete(id);

    try {
      await checkMedicineNotifications();
    } catch (notificationError) {
      console.error(
        "Medicine notification error:",
        notificationError.message
      );
    }

    return res.status(200).json({
      success: true,
      message: "Purchase deleted successfully",
    });
  } catch (error) {
    console.error("Delete purchase error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

