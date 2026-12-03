
import mongoose from "mongoose";

const customerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      default: "",
      trim: true,
      lowercase: true,
    },

    address: {
      type: String,
      default: "",
      trim: true,
    },

    // Total number of purchases
    purchases: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Total amount sold on credit
    totalCreditAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Total amount received against credit
    totalPaidAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Current remaining udhar
    outstandingBalance: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

const Customer = mongoose.model("Customer", customerSchema);

export default Customer;
