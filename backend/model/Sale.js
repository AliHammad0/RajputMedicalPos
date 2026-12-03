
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
  },
  { _id: false }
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

    // Direct customer reference
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      default: null,
    },

    // Customer mobile number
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

    // Final sale amount
    total: {
      type: Number,
      required: true,
      min: 0,
    },

    // Amount customer has paid
    paidAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Remaining customer udhar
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
