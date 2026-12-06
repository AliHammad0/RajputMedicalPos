
import mongoose from "mongoose";

// ============================================
// SALE ITEM SCHEMA
// ============================================

const saleItemSchema = new mongoose.Schema(
  {
    medicine: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Medicine",
      default: null,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    purchasePrice: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },

    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },

    discount: {
      type: Number,
      default: 0,
      min: 0,
    },

    netSaleAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    costTotal: {
      type: Number,
      default: 0,
      min: 0,
    },

    profit: {
      type: Number,
      default: 0,
    },

    refundedQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },

    refundedAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    refundedCost: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: false }
);

// ============================================
// REFUND ITEM SCHEMA
// ============================================

const refundItemSchema = new mongoose.Schema(
  {
    medicine: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Medicine",
      default: null,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    purchasePrice: {
      type: Number,
      default: 0,
      min: 0,
    },

    refundAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    refundCost: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: false }
);

// ============================================
// REFUND HISTORY SCHEMA
// ============================================

const refundSchema = new mongoose.Schema(
  {
    refundNumber: {
      type: String,
      required: true,
    },

    items: {
      type: [refundItemSchema],
      required: true,
      validate: {
        validator: (items) => items.length > 0,
        message: "Refund must contain at least one item",
      },
    },

    totalQuantity: {
      type: Number,
      required: true,
      min: 1,
    },

    refundAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    refundCost: {
      type: Number,
      default: 0,
      min: 0,
    },

    refundMethod: {
      type: String,
      enum: ["Cash", "Card"],
      default: "Cash",
    },

    reason: {
      type: String,
      default: "",
      trim: true,
    },

    processedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// ============================================
// MAIN SALE SCHEMA
// ============================================

const saleSchema = new mongoose.Schema(
  {
    invoice: {
      type: String,
      required: true,
      unique: true,
    },

    customer: {
      type: String,
      default: "Walk-in Customer",
      trim: true,
    },

    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      default: null,
    },

    customerPhone: {
      type: String,
      default: "",
      trim: true,
    },

    items: {
      type: [saleItemSchema],
      required: true,
      validate: {
        validator: (items) => items.length > 0,
        message: "Sale must contain at least one item",
      },
    },

    totalItems: {
      type: Number,
      required: true,
      min: 1,
    },

    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },

    discount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // ========================================
    // DOCTOR FEE AND CHARITY
    // ========================================

    doctorPracticeFee: {
      type: Number,
      default: 0,
      min: 0,
    },

    charityDonation: {
      type: Number,
      default: 0,
      min: 0,
    },

    charityAppliedAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Original sale amount (never overwrite on refund)
    total: {
      type: Number,
      required: true,
      min: 0,
    },

    paidAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    remainingBalance: {
      type: Number,
      default: 0,
      min: 0,
    },

    paymentStatus: {
      type: String,
      enum: ["Paid", "Partial", "Unpaid"],
      default: "Paid",
    },

    totalCost: {
      type: Number,
      default: 0,
      min: 0,
    },

    profit: {
      type: Number,
      default: 0,
    },

    payment: {
      type: String,
      enum: ["Cash", "Card", "Udhar", "Partial"],
      required: true,
    },

    status: {
      type: String,
      enum: ["Completed", "Cancelled"],
      default: "Completed",
    },

    // ========================================
    // REFUND INFORMATION
    // ========================================

    refunds: {
      type: [refundSchema],
      default: [],
    },

    refundedAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    refundedQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },

    refundedCost: {
      type: Number,
      default: 0,
      min: 0,
    },

    refundedProfit: {
      type: Number,
      default: 0,
    },

    refundStatus: {
      type: String,
      enum: ["None", "Partial", "Full"],
      default: "None",
    },
  },
  {
    timestamps: true,
  }
);

// ============================================
// MODEL
// ============================================

const Sale = mongoose.model("Sale", saleSchema);

export default Sale;
