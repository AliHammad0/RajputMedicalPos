
import mongoose from "mongoose";
import Sale from "../model/Sale.js";
import Medicine from "../model/Medicine.js";
import Customer from "../model/Customer.js";
import CustomerPayment from "../model/CustomerPayment.js";
import Notification from "../model/Notification.js";
import { checkMedicineNotifications } from "../services/notificationService.js";

// ============================================
// CREATE SALE
// ============================================

export const createSale = async (req, res) => {
  const stockUpdates = [];
  let savedSale = null;
  let linkedCustomer = null;
  let customerSnapshot = null;

  const restoreStock = async () => {
    for (const update of stockUpdates) {
      await Medicine.updateOne(
        { _id: update.medicine },
        { $inc: { stock: update.quantity } }
      );
    }

    stockUpdates.length = 0;
  };

  const rollbackCustomer = async () => {
    if (!linkedCustomer || !customerSnapshot) return;

    await Customer.updateOne(
      { _id: linkedCustomer._id },
      { $set: customerSnapshot }
    );
  };

  try {
    const {
      customer,
      customerPhone = "",
      customerId,
      items,
      payment,
      paidAmount,
      discount = 0,
      doctorPracticeFee = 0,
      charityDonation = 0,
      charityAppliedAmount,
    } = req.body;

    // ========================================
    // NORMALIZE CUSTOMER DETAILS
    // ========================================

    const rawCustomerName =
      typeof customer === "string"
        ? customer.trim()
        : "";

    const customerName =
      rawCustomerName.toLowerCase() === "walk-in customer"
        ? ""
        : rawCustomerName;

    const cleanPhone =
      typeof customerPhone === "string"
        ? customerPhone.trim()
        : "";

    // ========================================
    // VALIDATE ITEMS
    // ========================================

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please add at least one medicine",
      });
    }

    if (!["Cash", "Card", "Udhar", "Partial"].includes(payment)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method",
      });
    }

    // ========================================
    // FIND SELECTED CUSTOMER
    // ========================================

    if (customerId) {
      if (!mongoose.Types.ObjectId.isValid(customerId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid customer ID",
        });
      }

      linkedCustomer = await Customer.findById(customerId);

      if (!linkedCustomer) {
        return res.status(404).json({
          success: false,
          message: "Selected customer not found",
        });
      }

      customerSnapshot = {
        name: linkedCustomer.name,
        purchases: linkedCustomer.purchases,
        totalCreditAmount: linkedCustomer.totalCreditAmount,
        totalPaidAmount: linkedCustomer.totalPaidAmount,
        outstandingBalance: linkedCustomer.outstandingBalance,
      };
    }

    const effectiveCustomerName =
      linkedCustomer?.name || customerName;

    const effectiveCustomerPhone =
      linkedCustomer?.phone || cleanPhone;

    // ========================================
    // CUSTOMER VALIDATION
    // ========================================

    if (payment === "Udhar" && !effectiveCustomerName) {
      return res.status(400).json({
        success: false,
        message: "Udhar sale ke liye customer ka naam zaroori hai.",
      });
    }

    if (
      payment === "Partial" &&
      (!effectiveCustomerName || !effectiveCustomerPhone)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Partial sale ke liye customer name aur phone required hain.",
      });
    }

    // ========================================
    // VALIDATE AND GROUP ITEMS
    // ========================================

    const groupedItems = new Map();

    for (const item of items) {
      const quantity = Number(item.quantity);
      const price = Number(item.price);

      if (
        !item.medicine ||
        !mongoose.Types.ObjectId.isValid(item.medicine) ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        !Number.isFinite(price) ||
        price < 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid medicine item details or medicine ID",
        });
      }

      const medicineId = String(item.medicine);

      if (groupedItems.has(medicineId)) {
        const existing = groupedItems.get(medicineId);

        if (existing.price !== price) {
          return res.status(400).json({
            success: false,
            message: "Different prices found for the same medicine",
          });
        }

        existing.quantity += quantity;
      } else {
        groupedItems.set(medicineId, {
          medicine: item.medicine,
          quantity,
          price,
        });
      }
    }

    // ========================================
    // FETCH MEDICINES AND CALCULATE COST
    // ========================================

    const formattedItems = [];

    for (const item of groupedItems.values()) {
      const medicine = await Medicine.findById(item.medicine);

      if (!medicine) {
        return res.status(404).json({
          success: false,
          message: "Medicine not found",
        });
      }

      const purchasePrice = Number(medicine.purchasePrice || 0);

      if (
        !Number.isFinite(purchasePrice) ||
        purchasePrice <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: `Please add a valid purchase price for ${medicine.name} before selling`,
        });
      }

      const itemSubtotal = item.quantity * item.price;
      const costTotal = item.quantity * purchasePrice;

      formattedItems.push({
        medicine: medicine._id,
        name: medicine.name,
        quantity: item.quantity,
        price: item.price,
        purchasePrice,
        subtotal: itemSubtotal,
        costTotal,
      });
    }

    // ========================================
    // CALCULATE TOTALS
    // ========================================

    const subtotal = Number(
      formattedItems.reduce(
        (sum, item) => sum + item.subtotal,
        0
      ).toFixed(2)
    );

    const safeDiscount = Number(discount);

    if (
      !Number.isFinite(safeDiscount) ||
      safeDiscount < 0 ||
      safeDiscount > subtotal
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid discount amount",
      });
    }

    const safeDoctorPracticeFee = Number(doctorPracticeFee);

    if (
      !Number.isFinite(safeDoctorPracticeFee) ||
      safeDoctorPracticeFee < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctor practice fee",
      });
    }

    const requestedCharity = Number(
      charityAppliedAmount !== undefined
        ? charityAppliedAmount
        : charityDonation
    );

    const medicineAmountAfterDiscount = Number(
      (subtotal - safeDiscount).toFixed(2)
    );

    if (
      !Number.isFinite(requestedCharity) ||
      requestedCharity < 0 ||
      requestedCharity > medicineAmountAfterDiscount
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid charity donation amount",
      });
    }

    const safeCharityDonation = Number(
      requestedCharity.toFixed(2)
    );

    const safeCharityAppliedAmount = safeCharityDonation;

    // Medicine amount - charity + doctor fee
    const total = Number(
      (
        medicineAmountAfterDiscount -
        safeCharityAppliedAmount +
        safeDoctorPracticeFee
      ).toFixed(2)
    );

    const totalItems = formattedItems.reduce(
      (sum, item) => sum + item.quantity,
      0
    );

    const totalCost = Number(
      formattedItems.reduce(
        (sum, item) => sum + item.costTotal,
        0
      ).toFixed(2)
    );

    // ========================================
    // CALCULATE PAYMENT
    // ========================================

    let safePaidAmount = 0;

    if (payment === "Cash" || payment === "Card") {
      safePaidAmount = total;
    } else if (payment === "Udhar") {
      safePaidAmount = 0;
    } else if (payment === "Partial") {
      safePaidAmount = Number(paidAmount);

      if (
        !Number.isFinite(safePaidAmount) ||
        safePaidAmount <= 0 ||
        safePaidAmount >= total
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Partial payment must be greater than zero and less than the sale total",
        });
      }
    }

    const remainingBalance = Number(
      (total - safePaidAmount).toFixed(2)
    );

    const paymentStatus =
      remainingBalance <= 0
        ? "Paid"
        : safePaidAmount > 0
        ? "Partial"
        : "Unpaid";

    // ========================================
    // DISCOUNT + CHARITY ALLOCATION
    // ========================================

    const totalMedicineReduction = Number(
      (safeDiscount + safeCharityAppliedAmount).toFixed(2)
    );

    formattedItems.forEach((item, index) => {
      const itemReduction =
        subtotal > 0
          ? (item.subtotal / subtotal) * totalMedicineReduction
          : 0;

      item.discount = Number(itemReduction.toFixed(2));

      if (index === formattedItems.length - 1) {
        const allocatedReduction = formattedItems
          .slice(0, -1)
          .reduce(
            (sum, previous) => sum + previous.discount,
            0
          );

        item.discount = Number(
          (totalMedicineReduction - allocatedReduction).toFixed(2)
        );
      }

      item.netSaleAmount = Number(
        (item.subtotal - item.discount).toFixed(2)
      );

      item.profit = Number(
        (item.netSaleAmount - item.costTotal).toFixed(2)
      );
    });

    // Doctor fee is included in the sale total.
    const totalProfit = Number(
      (total - totalCost).toFixed(2)
    );

    // ========================================
    // DEDUCT STOCK
    // ========================================

    for (const item of formattedItems) {
      const updatedMedicine = await Medicine.findOneAndUpdate(
        {
          _id: item.medicine,
          stock: { $gte: item.quantity },
        },
        {
          $inc: {
            stock: -item.quantity,
          },
        },
        { new: true }
      );

      if (!updatedMedicine) {
        await restoreStock();
        await rollbackCustomer();

        const medicineExists = await Medicine.exists({
          _id: item.medicine,
        });

        return res.status(400).json({
          success: false,
          message: medicineExists
            ? `Insufficient stock for ${item.name}`
            : `Medicine not found: ${item.name}`,
        });
      }

      stockUpdates.push({
        medicine: item.medicine,
        quantity: item.quantity,
      });
    }

    // ========================================
    // SAVE SALE
    // ========================================

    const finalCustomerName =
      effectiveCustomerName || "Walk-in Customer";

    const finalCustomerPhone =
      effectiveCustomerPhone || "";

    savedSale = await Sale.create({
      invoice: `SALE-${Date.now()}`,
      customer: finalCustomerName,
      customerId: linkedCustomer?._id || null,
      customerPhone: finalCustomerPhone,

      items: formattedItems,
      totalItems,
      subtotal,
      discount: safeDiscount,

      doctorPracticeFee: safeDoctorPracticeFee,
      charityDonation: safeCharityDonation,
      charityAppliedAmount: safeCharityAppliedAmount,

      total,
      paidAmount: safePaidAmount,
      remainingBalance,
      paymentStatus,
      totalCost,
      profit: totalProfit,
      payment,
      status: "Completed",
    });

    // ========================================
    // UPDATE EXISTING CUSTOMER ACCOUNT
    // ========================================

    if (linkedCustomer) {
      linkedCustomer.purchases =
        Number(linkedCustomer.purchases || 0) + 1;

      linkedCustomer.totalCreditAmount = Number(
        (
          Number(linkedCustomer.totalCreditAmount || 0) +
          remainingBalance
        ).toFixed(2)
      );

      linkedCustomer.totalPaidAmount = Number(
        (
          Number(linkedCustomer.totalPaidAmount || 0) +
          safePaidAmount
        ).toFixed(2)
      );

      linkedCustomer.outstandingBalance = Number(
        (
          Number(linkedCustomer.outstandingBalance || 0) +
          remainingBalance
        ).toFixed(2)
      );

      await linkedCustomer.save();
    }

    stockUpdates.length = 0;

    // ========================================
    // SALE NOTIFICATION
    // ========================================

    try {
      await Notification.create({
        title: "New Sale Completed",
        message: `Sale ${savedSale.invoice} completed. Total: Rs. ${savedSale.total}. Paid: Rs. ${savedSale.paidAmount}. Remaining: Rs. ${savedSale.remainingBalance}`,
        type: "New Sale",
        sale: savedSale._id,
      });
    } catch (notificationError) {
      console.error(
        "Sale notification error:",
        notificationError.message
      );
    }

    // ========================================
    // CHECK STOCK AND EXPIRY NOTIFICATIONS
    // ========================================

    try {
      await checkMedicineNotifications();
    } catch (notificationError) {
      console.error(
        "Medicine notification error:",
        notificationError.message
      );
    }

    return res.status(201).json({
      success: true,
      message: "Sale completed successfully",
      sale: savedSale,

      customer: linkedCustomer
        ? {
            id: linkedCustomer._id,
            name: linkedCustomer.name,
            phone: linkedCustomer.phone,
            outstandingBalance:
              linkedCustomer.outstandingBalance,
          }
        : null,

      summary: {
        subtotal,
        discount: safeDiscount,
        doctorPracticeFee: safeDoctorPracticeFee,
        charityDonation: safeCharityDonation,
        charityAppliedAmount: safeCharityAppliedAmount,
        total,
        paidAmount: safePaidAmount,
        remainingBalance,
        paymentStatus,
        totalCost,
        profit: totalProfit,
        totalItems,
      },
    });
  } catch (error) {
    try {
      if (savedSale) {
        await Sale.findByIdAndDelete(savedSale._id);
      }

      await restoreStock();
      await rollbackCustomer();
    } catch (rollbackError) {
      console.error(
        "Sale rollback error:",
        rollbackError.message
      );
    }

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// GET ALL SALES
// ============================================

export const getAllSales = async (req, res) => {
  try {
    const {
      search,
      payment,
      startDate,
      endDate,
    } = req.query;

    const filter = {
      status: "Completed",
    };

    if (payment && payment !== "All") {
      filter.payment = payment;
    }

    if (search) {
      filter.$or = [
        { invoice: { $regex: search, $options: "i" } },
        { customer: { $regex: search, $options: "i" } },
        { customerPhone: { $regex: search, $options: "i" } },
      ];
    }

    if (startDate || endDate) {
      filter.createdAt = {};

      if (startDate) {
        const start = new Date(startDate);

        if (Number.isNaN(start.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid start date",
          });
        }

        start.setHours(0, 0, 0, 0);
        filter.createdAt.$gte = start;
      }

      if (endDate) {
        const end = new Date(endDate);

        if (Number.isNaN(end.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid end date",
          });
        }

        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const sales = await Sale.find(filter).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: sales.length,
      sales,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// GET SINGLE SALE / RECEIPT
// ============================================

export const getSaleById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid sale ID",
      });
    }

    const sale = await Sale.findById(req.params.id);

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: "Sale not found",
      });
    }

    return res.status(200).json({
      success: true,
      sale,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

 // ============================================
// MONTHLY SALES AND PROFIT REPORT
// ============================================

export const getMonthlySalesReport = async (req, res) => {
  try {
    const { month } = req.query;

    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
      return res.status(400).json({
        success: false,
        message: "Please provide month in YYYY-MM format",
      });
    }

    const [year, monthNumber] = month.split("-").map(Number);

    if (monthNumber < 1 || monthNumber > 12) {
      return res.status(400).json({
        success: false,
        message: "Invalid month",
      });
    }

    const startDate = new Date(
      year, monthNumber - 1, 1, 0, 0, 0, 0
    );

    const endDate = new Date(
      year, monthNumber, 1, 0, 0, 0, 0
    );

    const sales = await Sale.find({
      createdAt: {
        $gte: startDate,
        $lt: endDate,
      },
      status: "Completed",
    }).sort({ createdAt: 1 });

    const totalSales = sales.length;

    const totalRevenue = sales.reduce(
      (sum, sale) => sum + Number(sale.total || 0),
      0
    );

    const totalCost = sales.reduce(
      (sum, sale) => sum + Number(sale.totalCost || 0),
      0
    );

    const totalProfit = sales.reduce(
      (sum, sale) =>
        sum +
        Number(
          sale.profit ??
            (Number(sale.total || 0) -
              Number(sale.totalCost || 0))
        ),
      0
    );

    const doctorPracticeFee = sales.reduce(
      (sum, sale) =>
        sum + Number(sale.doctorPracticeFee || 0),
      0
    );

    const charitySupportGiven = sales.reduce(
      (sum, sale) =>
        sum +
        Number(
          sale.charityAppliedAmount ??
            sale.charityDonation ??
            0
        ),
      0
    );

    const getPaidAmount = (sale) => {
      if (
        sale.paidAmount !== undefined &&
        sale.paidAmount !== null
      ) {
        return Number(sale.paidAmount);
      }

      return ["Cash", "Card"].includes(sale.payment)
        ? Number(sale.total || 0)
        : 0;
    };

    const getRemainingBalance = (sale) => {
      if (
        sale.remainingBalance !== undefined &&
        sale.remainingBalance !== null
      ) {
        return Number(sale.remainingBalance);
      }

      return Math.max(
        0,
        Number(sale.total || 0) - getPaidAmount(sale)
      );
    };

    const collectedAmount = sales.reduce(
      (sum, sale) => sum + getPaidAmount(sale),
      0
    );

    const outstandingBalance = sales.reduce(
      (sum, sale) => sum + getRemainingBalance(sale),
      0
    );

    const cashSales = sales
      .filter((sale) => sale.payment === "Cash")
      .reduce(
        (sum, sale) => sum + Number(sale.total || 0),
        0
      );

    const cardSales = sales
      .filter((sale) => sale.payment === "Card")
      .reduce(
        (sum, sale) => sum + Number(sale.total || 0),
        0
      );

    const udharSales = sales
      .filter((sale) => sale.payment === "Udhar")
      .reduce(
        (sum, sale) => sum + getRemainingBalance(sale),
        0
      );

    const partialSales = sales
      .filter((sale) => sale.payment === "Partial")
      .reduce(
        (sum, sale) => sum + getRemainingBalance(sale),
        0
      );

    const itemsSold = sales.reduce(
      (sum, sale) => sum + Number(sale.totalItems || 0),
      0
    );

    const dailySales = {};

    sales.forEach((sale) => {
      const date = new Date(sale.createdAt).toLocaleDateString(
        "en-CA"
      );

      if (!dailySales[date]) {
        dailySales[date] = {
          date,
          totalSales: 0,
          revenue: 0,
          collected: 0,
          outstanding: 0,
          cost: 0,
          profit: 0,
          itemsSold: 0,
          doctorPracticeFee: 0,
          charitySupportGiven: 0,
        };
      }

      const revenue = Number(sale.total || 0);
      const cost = Number(sale.totalCost || 0);
      const paid = getPaidAmount(sale);
      const remaining = getRemainingBalance(sale);

      dailySales[date].totalSales += 1;
      dailySales[date].revenue += revenue;
      dailySales[date].collected += paid;
      dailySales[date].outstanding += remaining;
      dailySales[date].cost += cost;

      dailySales[date].profit += Number(
        sale.profit ?? revenue - cost
      );

      dailySales[date].itemsSold += Number(
        sale.totalItems || 0
      );

      dailySales[date].doctorPracticeFee += Number(
        sale.doctorPracticeFee || 0
      );

      dailySales[date].charitySupportGiven += Number(
        sale.charityAppliedAmount ??
          sale.charityDonation ??
          0
      );
    });

    return res.status(200).json({
      success: true,
      month,

      summary: {
        totalSales,
        totalRevenue: Number(totalRevenue.toFixed(2)),
        totalCost: Number(totalCost.toFixed(2)),
        totalProfit: Number(totalProfit.toFixed(2)),

        doctorPracticeFee: Number(
          doctorPracticeFee.toFixed(2)
        ),

        charitySupportGiven: Number(
          charitySupportGiven.toFixed(2)
        ),

        cashSales: Number(cashSales.toFixed(2)),
        cardSales: Number(cardSales.toFixed(2)),
        udharSales: Number(udharSales.toFixed(2)),
        partialSales: Number(partialSales.toFixed(2)),
        collectedAmount: Number(collectedAmount.toFixed(2)),
        outstandingBalance: Number(
          outstandingBalance.toFixed(2)
        ),
        itemsSold,
      },

      dailySales: Object.values(dailySales),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// DELETE SALE AND RESTORE STOCK
// ============================================

export const deleteSale = async (req, res) => {
  const restoredStock = [];
  let updatedCustomer = null;
  let customerSnapshot = null;

  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid sale ID",
      });
    }

    const sale = await Sale.findById(id);

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: "Sale not found",
      });
    }

    const hasPaymentHistory = await CustomerPayment.exists({
      "allocations.sale": sale._id,
    });

    if (hasPaymentHistory) {
      return res.status(400).json({
        success: false,
        message:
          "This sale has received customer payments. It cannot be deleted because payment history must be preserved.",
      });
    }

    // ========================================
    // FIND LINKED CUSTOMER
    // ========================================

    if (sale.status === "Completed") {
      if (sale.customerId) {
        updatedCustomer = await Customer.findById(
          sale.customerId
        );
      }

      if (!updatedCustomer && sale.customerPhone) {
        updatedCustomer = await Customer.findOne({
          phone: sale.customerPhone,
        });
      }
    }

    // ========================================
    // CHECK STOCK MEDICINES
    // ========================================

    if (sale.status === "Completed") {
      for (const item of sale.items) {
        const medicineExists = await Medicine.exists({
          _id: item.medicine,
        });

        if (!medicineExists) {
          return res.status(400).json({
            success: false,
            message: `Medicine not found while restoring stock: ${item.name}`,
          });
        }
      }
    }

    // ========================================
    // REVERSE CUSTOMER ACCOUNT TOTALS
    // ========================================

    if (updatedCustomer) {
      customerSnapshot = {
        purchases: updatedCustomer.purchases,
        totalCreditAmount: updatedCustomer.totalCreditAmount,
        totalPaidAmount: updatedCustomer.totalPaidAmount,
        outstandingBalance: updatedCustomer.outstandingBalance,
      };

      const salePaidAmount =
        sale.paidAmount !== undefined &&
        sale.paidAmount !== null
          ? Number(sale.paidAmount)
          : ["Cash", "Card"].includes(sale.payment)
          ? Number(sale.total || 0)
          : 0;

      const saleRemainingBalance =
        sale.remainingBalance !== undefined &&
        sale.remainingBalance !== null
          ? Number(sale.remainingBalance)
          : Math.max(
              0,
              Number(sale.total || 0) - salePaidAmount
            );

      updatedCustomer.purchases = Math.max(
        0,
        Number(updatedCustomer.purchases || 0) - 1
      );

      updatedCustomer.totalCreditAmount = Number(
        Math.max(
          0,
          Number(updatedCustomer.totalCreditAmount || 0) -
            saleRemainingBalance
        ).toFixed(2)
      );

      updatedCustomer.totalPaidAmount = Number(
        Math.max(
          0,
          Number(updatedCustomer.totalPaidAmount || 0) -
            salePaidAmount
        ).toFixed(2)
      );

      updatedCustomer.outstandingBalance = Number(
        Math.max(
          0,
          Number(updatedCustomer.outstandingBalance || 0) -
            saleRemainingBalance
        ).toFixed(2)
      );

      await updatedCustomer.save();
    }

    // ========================================
    // RESTORE STOCK
    // ========================================

    if (sale.status === "Completed") {
      for (const item of sale.items) {
        await Medicine.updateOne(
          { _id: item.medicine },
          {
            $inc: {
              stock: Number(item.quantity || 0),
            },
          }
        );

        restoredStock.push({
          medicine: item.medicine,
          quantity: Number(item.quantity || 0),
        });
      }
    }

    // ========================================
    // DELETE SALE
    // ========================================

    await Sale.findByIdAndDelete(id);

    try {
      await checkMedicineNotifications();
    } catch (notificationError) {
      console.error(
        "Medicine notification error:",
        notificationError.message
      );
    }

    return res.status(200).json({
      success: true,
      message:
        "Sale deleted, stock restored and customer account updated successfully",
    });
  } catch (error) {
    try {
      for (const update of restoredStock) {
        await Medicine.updateOne(
          { _id: update.medicine },
          {
            $inc: {
              stock: -update.quantity,
            },
          }
        );
      }

      if (updatedCustomer && customerSnapshot) {
        await Customer.updateOne(
          { _id: updatedCustomer._id },
          { $set: customerSnapshot }
        );
      }
    } catch (rollbackError) {
      console.error(
        "Delete sale rollback error:",
        rollbackError.message
      );
    }

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// REFUND SALE
// ============================================

export const refundSale = async (req, res) => {
  const restoredStock = [];
  let updatedCustomer = null;
  let customerSnapshot = null;

  try {
    const { id } = req.params;
    const {
      items,
      refundMethod = "Cash",
      reason = "",
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid sale ID",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please select medicines for refund",
      });
    }

    if (!["Cash", "Card"].includes(refundMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid refund method",
      });
    }

    const sale = await Sale.findById(id);

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: "Sale not found",
      });
    }

    if (sale.status !== "Completed") {
      return res.status(400).json({
        success: false,
        message: "Only completed sales can be refunded",
      });
    }

    // ========================================
    // GROUP DUPLICATE REFUND ITEMS
    // ========================================

    const groupedItems = new Map();

    for (const item of items) {
      const medicineId = String(
        item.medicine || item.medicineId || ""
      );

      const quantity = Number(item.quantity);

      if (
        !mongoose.Types.ObjectId.isValid(medicineId) ||
        !Number.isInteger(quantity) ||
        quantity < 1
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid refund item details",
        });
      }

      if (groupedItems.has(medicineId)) {
        groupedItems.get(medicineId).quantity += quantity;
      } else {
        groupedItems.set(medicineId, {
          medicine: medicineId,
          quantity,
        });
      }
    }

    // ========================================
    // VALIDATE REFUND QUANTITIES
    // ========================================

    const refundItems = [];
    let totalRefundAmount = 0;
    let totalRefundCost = 0;
    let totalRefundQuantity = 0;

    for (const requested of groupedItems.values()) {
      const saleItem = sale.items.find(
        (item) =>
          String(item.medicine) === String(requested.medicine)
      );

      if (!saleItem) {
        return res.status(400).json({
          success: false,
          message: "Medicine does not belong to this sale",
        });
      }

      const alreadyRefunded = Number(
        saleItem.refundedQuantity || 0
      );

      const availableQuantity =
        Number(saleItem.quantity) - alreadyRefunded;

      if (requested.quantity > availableQuantity) {
        return res.status(400).json({
          success: false,
          message: `Only ${availableQuantity} quantity available for refund: ${saleItem.name}`,
        });
      }

      const medicineExists = await Medicine.exists({
        _id: requested.medicine,
      });

      if (!medicineExists) {
        return res.status(404).json({
          success: false,
          message: `Medicine not found: ${saleItem.name}`,
        });
      }

      const originalNetAmount = Number(
        saleItem.netSaleAmount ??
        (saleItem.subtotal - Number(saleItem.discount || 0))
      );

      const previousRefundAmount = Number(
        saleItem.refundedAmount || 0
      );

      const newRefundedQuantity =
        alreadyRefunded + requested.quantity;

      let itemRefundAmount;

      if (newRefundedQuantity === Number(saleItem.quantity)) {
        itemRefundAmount = Number(
          (originalNetAmount - previousRefundAmount).toFixed(2)
        );
      } else {
        itemRefundAmount = Number(
          (
            (originalNetAmount * requested.quantity) /
            Number(saleItem.quantity)
          ).toFixed(2)
        );
      }

      const purchasePrice = Number(
        saleItem.purchasePrice || 0
      );

      const itemRefundCost = Number(
        (purchasePrice * requested.quantity).toFixed(2)
      );

      refundItems.push({
        medicine: saleItem.medicine,
        name: saleItem.name,
        quantity: requested.quantity,
        price: Number(saleItem.price || 0),
        purchasePrice,
        refundAmount: itemRefundAmount,
        refundCost: itemRefundCost,
      });

      totalRefundAmount += itemRefundAmount;
      totalRefundCost += itemRefundCost;
      totalRefundQuantity += requested.quantity;
    }

    totalRefundAmount = Number(totalRefundAmount.toFixed(2));
    totalRefundCost = Number(totalRefundCost.toFixed(2));

    // ========================================
    // FIND LINKED CUSTOMER
    // ========================================

    if (sale.customerId) {
      updatedCustomer = await Customer.findById(
        sale.customerId
      );

      if (updatedCustomer) {
        customerSnapshot = {
          totalCreditAmount: updatedCustomer.totalCreditAmount,
          totalPaidAmount: updatedCustomer.totalPaidAmount,
          outstandingBalance: updatedCustomer.outstandingBalance,
        };
      }
    }

    // ========================================
    // ADJUST CUSTOMER BALANCE
    // ========================================

    const currentOutstanding = Math.max(
      0,
      Number(sale.remainingBalance || 0)
    );

    const creditAdjustment = Math.min(
      totalRefundAmount,
      currentOutstanding
    );

    const cashRefund = Number(
      (totalRefundAmount - creditAdjustment).toFixed(2)
    );

    if (updatedCustomer) {
      updatedCustomer.totalCreditAmount = Number(
        Math.max(
          0,
          Number(updatedCustomer.totalCreditAmount || 0) -
            creditAdjustment
        ).toFixed(2)
      );

      updatedCustomer.outstandingBalance = Number(
        Math.max(
          0,
          Number(updatedCustomer.outstandingBalance || 0) -
            creditAdjustment
        ).toFixed(2)
      );

      updatedCustomer.totalPaidAmount = Number(
        Math.max(
          0,
          Number(updatedCustomer.totalPaidAmount || 0) -
            cashRefund
        ).toFixed(2)
      );
    }

    // ========================================
    // RESTORE MEDICINE STOCK
    // ========================================

    for (const item of refundItems) {
      const updatedMedicine = await Medicine.findByIdAndUpdate(
        item.medicine,
        {
          $inc: {
            stock: item.quantity,
          },
        },
        { new: true }
      );

      if (!updatedMedicine) {
        throw new Error(
          `Could not restore stock for ${item.name}`
        );
      }

      restoredStock.push({
        medicine: item.medicine,
        quantity: item.quantity,
      });
    }

    // ========================================
    // UPDATE SALE ITEM REFUND RECORDS
    // ========================================

    for (const refundItem of refundItems) {
      const saleItem = sale.items.find(
        (item) =>
          String(item.medicine) === String(refundItem.medicine)
      );

      saleItem.refundedQuantity =
        Number(saleItem.refundedQuantity || 0) +
        refundItem.quantity;

      saleItem.refundedAmount = Number(
        (
          Number(saleItem.refundedAmount || 0) +
          refundItem.refundAmount
        ).toFixed(2)
      );

      saleItem.refundedCost = Number(
        (
          Number(saleItem.refundedCost || 0) +
          refundItem.refundCost
        ).toFixed(2)
      );
    }

    // ========================================
    // UPDATE SALE REFUND TOTALS
    // ========================================

    sale.refundedAmount = Number(
      (
        Number(sale.refundedAmount || 0) +
        totalRefundAmount
      ).toFixed(2)
    );

    sale.refundedCost = Number(
      (
        Number(sale.refundedCost || 0) +
        totalRefundCost
      ).toFixed(2)
    );

    sale.refundedQuantity =
      Number(sale.refundedQuantity || 0) +
      totalRefundQuantity;

    sale.refundedProfit = Number(
      (sale.refundedAmount - sale.refundedCost).toFixed(2)
    );

    sale.remainingBalance = Number(
      Math.max(
        0,
        Number(sale.remainingBalance || 0) -
          creditAdjustment
      ).toFixed(2)
    );

    sale.paidAmount = Number(
      Math.max(
        0,
        Number(sale.paidAmount || 0) - cashRefund
      ).toFixed(2)
    );

    const allItemsFullyRefunded = sale.items.every(
      (item) =>
        Number(item.refundedQuantity || 0) >=
        Number(item.quantity)
    );

    sale.refundStatus = allItemsFullyRefunded
      ? "Full"
      : "Partial";

    // ========================================
    // SAVE REFUND HISTORY
    // ========================================

    sale.refunds.push({
      refundNumber: `REF-${Date.now()}`,
      items: refundItems,
      totalQuantity: totalRefundQuantity,
      refundAmount: totalRefundAmount,
      refundCost: totalRefundCost,
      refundMethod,
      reason: String(reason || "").trim(),
      processedAt: new Date(),
    });

    // ========================================
    // UPDATE PAYMENT STATUS
    // ========================================

    sale.paymentStatus =
      sale.remainingBalance <= 0
        ? "Paid"
        : sale.paidAmount > 0
        ? "Partial"
        : "Unpaid";

    // ========================================
    // SAVE CUSTOMER AND SALE
    // ========================================

    if (updatedCustomer) {
      await updatedCustomer.save();
    }

    await sale.save();

    // ========================================
    // NOTIFICATIONS
    // ========================================

    try {
      await checkMedicineNotifications();
    } catch (notificationError) {
      console.error(
        "Refund stock notification error:",
        notificationError.message
      );
    }

    return res.status(200).json({
      success: true,
      message: "Refund processed successfully",
      sale,
      refund: sale.refunds[sale.refunds.length - 1],
      summary: {
        totalRefundQuantity,
        totalRefundAmount,
        totalRefundCost,
        refundProfit: Number(
          (totalRefundAmount - totalRefundCost).toFixed(2)
        ),
        creditAdjustment,
        cashRefund,
        refundMethod,
        refundStatus: sale.refundStatus,
      },
    });
  } catch (error) {
    try {
      for (const update of restoredStock) {
        await Medicine.updateOne(
          { _id: update.medicine },
          {
            $inc: {
              stock: -update.quantity,
            },
          }
        );
      }

      if (updatedCustomer && customerSnapshot) {
        await Customer.updateOne(
          { _id: updatedCustomer._id },
          {
            $set: customerSnapshot,
          }
        );
      }
    } catch (rollbackError) {
      console.error(
        "Refund rollback error:",
        rollbackError.message
      );
    }

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
