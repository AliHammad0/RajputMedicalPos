import mongoose from "mongoose";

const settingsSchema = new mongoose.Schema(
  {
    lowStock: {
      type: Boolean,
      default: true,
    },
    expiry: {
      type: Boolean,
      default: true,
    },
    newSale: {
      type: Boolean,
      default: true,
    },
    purchase: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const Settings = mongoose.model("Settings", settingsSchema);

export default Settings;