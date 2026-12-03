
import Settings from "../model/Settings.js";

// GET SETTINGS
export const getSettings = async (req, res) => {
  try {
    let settings = await Settings.findOne();

    if (!settings) {
      settings = await Settings.create({});
    }

    res.status(200).json({
      success: true,
      settings,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// UPDATE SETTINGS
export const updateSettings = async (req, res) => {
  try {
    const { lowStock, expiry, newSale, purchase } = req.body;

    let settings = await Settings.findOne();

    if (!settings) {
      settings = await Settings.create({});
    }

    if (typeof lowStock === "boolean") {
      settings.lowStock = lowStock;
    }

    if (typeof expiry === "boolean") {
      settings.expiry = expiry;
    }

    if (typeof newSale === "boolean") {
      settings.newSale = newSale;
    }

    if (typeof purchase === "boolean") {
      settings.purchase = purchase;
    }

    await settings.save();

    res.status(200).json({
      success: true,
      message: "Settings updated successfully",
      settings,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
