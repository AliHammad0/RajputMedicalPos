
import Medicine from "../model/Medicine.js";
import Notification from "../model/Notification.js";

export const checkMedicineNotifications = async () => {
  try {
    const medicines = await Medicine.find();

    const today = new Date();

    const expiryLimit = new Date();
    expiryLimit.setDate(expiryLimit.getDate() + 30);

    for (const medicine of medicines) {
      // LOW STOCK CHECK
      const isLowStock = medicine.stock <= medicine.minStock;

      const existingStockAlert = await Notification.findOne({
        medicine: medicine._id,
        type: "Low Stock",
      });

      if (isLowStock && !existingStockAlert) {
        await Notification.create({
          title: "Low Stock Alert",
          message: `${medicine.name} stock is low. Available stock: ${medicine.stock}`,
          type: "Low Stock",
          medicine: medicine._id,
        });
      }

      // Remove alert when stock is recovered
      if (!isLowStock && existingStockAlert) {
        await Notification.deleteMany({
          medicine: medicine._id,
          type: "Low Stock",
        });
      }

      // EXPIRY CHECK
      const expiryDate = medicine.expiryDate
        ? new Date(medicine.expiryDate)
        : null;

      const isNearExpiry =
        expiryDate &&
        expiryDate >= today &&
        expiryDate <= expiryLimit;

      const isExpired = expiryDate && expiryDate < today;

      const existingExpiryAlert = await Notification.findOne({
        medicine: medicine._id,
        type: "Expiry",
      });

      if ((isNearExpiry || isExpired) && !existingExpiryAlert) {
        await Notification.create({
          title: isExpired ? "Medicine Expired" : "Expiry Alert",
          message: isExpired
            ? `${medicine.name} has expired. Please check its stock.`
            : `${medicine.name} will expire within 30 days.`,
          type: "Expiry",
          medicine: medicine._id,
        });
      }

      // Remove alert if expiry date is updated
      if (!isNearExpiry && !isExpired && existingExpiryAlert) {
        await Notification.deleteMany({
          medicine: medicine._id,
          type: "Expiry",
        });
      }
    }

    return {
      success: true,
      message: "Medicine notifications checked successfully",
    };
  } catch (error) {
    console.error("Medicine notification error:", error);
    throw error;
  }
};
