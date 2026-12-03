
import mongoose from "mongoose";

const customerPaymentSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },

    note: {
      type: String,
      default: "",
      trim: true,
    },

    paymentMethod: {
      type: String,
      enum: ["Cash", "Card"],
      default: "Cash",
    },

    // Which sales were paid by this payment
    allocations: [
      {
        sale: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Sale",
          required: true,
        },

        amount: {
          type: Number,
          required: true,
          min: 0.01,
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

const CustomerPayment = mongoose.model(
  "CustomerPayment",
  customerPaymentSchema
);

export default CustomerPayment;
