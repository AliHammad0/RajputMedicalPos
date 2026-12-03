
import mongoose from "mongoose";

const medicineSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Medicine name is required"],
      trim: true,
    },

    genericName: {
      type: String,
      trim: true,
      default: "",
    },

    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
    },

    manufacturer: {
      type: String,
      trim: true,
      default: "",
    },

    batchNumber: {
      type: String,
      trim: true,
      default: "",
    },

    // Single tablet price (old price field preserved)
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: 0,
    },

    // Single tablet price
    tabletPrice: {
      type: Number,
      min: 0,
      default: undefined,
    },

    // Tablets in one strip
    tabletsPerStrip: {
      type: Number,
      default: 10,
      min: 1,
    },

    // Full strip selling price
    stripPrice: {
      type: Number,
      min: 0,
      default: undefined,
    },

    purchasePrice: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Stock is stored as individual tablets
    stock: {
      type: Number,
      required: [true, "Stock is required"],
      min: 0,
      default: 0,
    },

    minStock: {
      type: Number,
      default: 10,
      min: 0,
    },

    expiryDate: {
      type: Date,
      default: null,
    },

    barcode: {
      type: String,
      trim: true,
      default: "",
    },

    image: {
      type: String,
      trim: true,
      default: "",
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },
  },
  {
    timestamps: true,
  }
);

const Medicine = mongoose.model("Medicine", medicineSchema);

export default Medicine;
