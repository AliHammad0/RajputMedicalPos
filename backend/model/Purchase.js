import mongoose from "mongoose";

// ============================================
// PURCHASE ITEM SCHEMA
// ============================================

const purchaseItemSchema = new mongoose.Schema(
  {
    medicine: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Medicine",
      required: true,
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

    purchasePrice: {
      type: Number,
      required: true,
      min: 0,
    },

    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

// ============================================
// MAIN PURCHASE SCHEMA
// ============================================

const purchaseSchema = new mongoose.Schema(
  {
    invoice: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    purchaseType: {
      type: String,
      enum: ["Regular", "Opening Stock", "Stock Adjustment"],
      default: "Regular",
    },

    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
      required: function () {
        return this.purchaseType === "Regular";
      },
    },

    supplierName: {
      type: String,
      required: function () {
        return this.purchaseType === "Regular";
      },
      trim: true,
      default: "",
    },

    items: {
      type: [purchaseItemSchema],
      required: true,
      validate: {
        validator: (items) => items.length > 0,
        message: "Purchase must contain at least one medicine",
      },
    },

    totalItems: {
      type: Number,
      default: 0,
      min: 0,
    },

    total: {
      type: Number,
      required: true,
      min: 0,
    },

    payment: {
      type: String,
      enum: ["Cash", "Credit", "Bank"],
      default: "Cash",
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
      default: "Unpaid",
    },

    date: {
      type: Date,
      default: Date.now,
    },

    status: {
      type: String,
      enum: ["Received", "Pending", "Cancelled"],
      default: "Received",
    },
  },
  {
    timestamps: true,
  }
);

// ============================================
// MODEL
// ============================================

const Purchase = mongoose.model("Purchase", purchaseSchema);

export default Purchase;