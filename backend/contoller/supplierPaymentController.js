
import mongoose from "mongoose";
import SupplierPayment from "../model/SupplierPayment.js";
import Purchase from "../model/Purchase.js";
import Supplier from "../model/Supplier.js";

// ============================================
// ADD SUPPLIER PAYMENT
// ============================================

export const addSupplierPayment = async (req, res) => {
  let paymentRecord = null;

  try {
    const { id } = req.params;
    const { amount, paymentMethod, date, note } = req.body;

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
        message: "Cannot pay for a cancelled purchase",
      });
    }

    const paymentAmount = Number(amount);

    if (
      amount === undefined ||
      amount === "" ||
      !Number.isFinite(paymentAmount) ||
      paymentAmount <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid payment amount",
      });
    }

    const currentPaid = Number(purchase.paidAmount || 0);
    const total = Number(purchase.total || 0);
    const remaining = Math.max(0, total - currentPaid);

    if (remaining <= 0) {
      return res.status(400).json({
        success: false,
        message: "This purchase is already fully paid",
      });
    }

    if (paymentAmount > remaining) {
      return res.status(400).json({
        success: false,
        message: `Maximum payable amount is Rs. ${remaining}`,
      });
    }

    const method = paymentMethod || "Cash";

    if (!["Cash", "Bank", "Card"].includes(method)) {
      return res.status(400).json({
        success: false,
        message: "Payment method must be Cash, Bank or Card",
      });
    }

    let paymentDate = new Date();

    if (date) {
      paymentDate = new Date(date);

      if (Number.isNaN(paymentDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid payment date",
        });
      }
    }

    const supplier = await Supplier.findById(purchase.supplier);

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found",
      });
    }

    // Save payment history
    paymentRecord = await SupplierPayment.create({
      supplier: supplier._id,
      supplierName: supplier.name,
      purchase: purchase._id,
      invoice: purchase.invoice,
      amount: paymentAmount,
      paymentMethod: method,
      date: paymentDate,
      note: note || "",
    });

    // Update purchase payment
    purchase.paidAmount = currentPaid + paymentAmount;

    purchase.remainingBalance = Math.max(
      0,
      total - purchase.paidAmount
    );

    if (purchase.remainingBalance === 0) {
      purchase.paymentStatus = "Paid";
    } else if (purchase.paidAmount > 0) {
      purchase.paymentStatus = "Partial";
    } else {
      purchase.paymentStatus = "Unpaid";
    }

    await purchase.save();

    return res.status(201).json({
      success: true,
      message: "Supplier payment saved successfully",
      data: {
        payment: paymentRecord,
        purchase: {
          _id: purchase._id,
          invoice: purchase.invoice,
          total: purchase.total,
          paidAmount: purchase.paidAmount,
          remainingBalance: purchase.remainingBalance,
          paymentStatus: purchase.paymentStatus,
        },
      },
    });
  } catch (error) {
    // Roll back payment record if purchase update fails
    if (paymentRecord?._id) {
      try {
        await SupplierPayment.findByIdAndDelete(paymentRecord._id);
      } catch (rollbackError) {
        console.error(
          "Payment rollback failed:",
          rollbackError.message
        );
      }
    }

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// GET PAYMENT HISTORY FOR ONE PURCHASE
// ============================================

export const getPurchasePaymentHistory = async (req, res) => {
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

    const payments = await SupplierPayment.find({
      purchase: purchase._id,
    }).sort({ date: -1, createdAt: -1 });

    const totalPaid = payments.reduce(
      (sum, item) => sum + Number(item.amount || 0),
      0
    );

    return res.status(200).json({
      success: true,
      purchase: {
        _id: purchase._id,
        invoice: purchase.invoice,
        total: purchase.total,
        paidAmount: purchase.paidAmount,
        remainingBalance: purchase.remainingBalance,
        paymentStatus: purchase.paymentStatus,
      },
      count: payments.length,
      totalPaid,
      data: payments,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// GET ALL PAYMENTS OF ONE SUPPLIER
// ============================================

export const getSupplierPaymentHistory = async (req, res) => {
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

    const payments = await SupplierPayment.find({
      supplier: supplierId,
    })
      .populate("purchase", "invoice total paymentStatus")
      .sort({ date: -1, createdAt: -1 });

    const totalPaid = payments.reduce(
      (sum, item) => sum + Number(item.amount || 0),
      0
    );

    return res.status(200).json({
      success: true,
      supplier,
      count: payments.length,
      totalPaid,
      data: payments,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
