
import mongoose from "mongoose";
import Customer from "../model/Customer.js";
import Sale from "../model/Sale.js";
import CustomerPayment from "../model/CustomerPayment.js";

// ============================================
// HELPER: ROUND AMOUNT
// ============================================

const roundAmount = (amount) =>
  Number(Number(amount || 0).toFixed(2));

// ============================================
// HELPER: GET SALE BALANCE
// Legacy Cash/Card sales are treated as fully paid.
// ============================================

const getSaleBalance = (sale) => {
  if (
    sale.remainingBalance !== undefined &&
    sale.remainingBalance !== null
  ) {
    return roundAmount(sale.remainingBalance);
  }

  if (["Cash", "Card"].includes(sale.payment)) {
    return 0;
  }

  return roundAmount(
    Number(sale.total || 0) -
      Number(sale.paidAmount || 0)
  );
};

const getSalePaidAmount = (sale) => {
  if (
    sale.paidAmount !== undefined &&
    sale.paidAmount !== null
  ) {
    return roundAmount(sale.paidAmount);
  }

  if (["Cash", "Card"].includes(sale.payment)) {
    return roundAmount(sale.total);
  }

  return 0;
};

// ============================================
// HELPER: CUSTOMER SALES FILTER
// New sales use customerId.
// Old sales without customerId use phone.
// ============================================

const getCustomerSalesFilter = (customer) => ({
  status: "Completed",
  $or: [
    { customerId: customer._id },
    {
      customerId: { $exists: false },
      customerPhone: customer.phone,
    },
    {
      customerId: null,
      customerPhone: customer.phone,
    },
  ],
});

// ============================================
// ADD CUSTOMER
// ============================================

export const addCustomer = async (req, res) => {
  try {
    const { name, phone, email, address } = req.body;

    if (
      typeof name !== "string" ||
      typeof phone !== "string" ||
      !name.trim() ||
      !phone.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Customer name and phone are required",
      });
    }

    const cleanPhone = phone.trim();

    const existingCustomer = await Customer.findOne({
      phone: cleanPhone,
    });

    if (existingCustomer) {
      return res.status(409).json({
        success: false,
        message: "Customer with this phone number already exists",
        data: existingCustomer,
      });
    }

    const customer = await Customer.create({
      name: name.trim(),
      phone: cleanPhone,
      email,
      address,
    });

    return res.status(201).json({
      success: true,
      message: "Customer added successfully",
      data: customer,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// GET ALL CUSTOMERS
// ============================================

export const getCustomers = async (req, res) => {
  try {
    const customers = await Customer.find().sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: customers.length,
      data: customers,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// GET SINGLE CUSTOMER
// ============================================

export const getCustomerById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
    }

    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: customer,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// GET CUSTOMER KHATA / LEDGER
// Includes sales and payment history
// ============================================

export const getCustomerLedger = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
    }

    const customer = await Customer.findById(id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    const sales = await Sale.find(
      getCustomerSalesFilter(customer)
    ).sort({
      createdAt: -1,
    });

    const payments = await CustomerPayment.find({
      customer: customer._id,
    })
      .sort({ createdAt: -1 })
      .populate("allocations.sale", "invoice total");

    const totalPurchases = sales.reduce(
      (sum, sale) =>
        sum + Number(sale.total || 0),
      0
    );

    const totalPaid = sales.reduce(
      (sum, sale) =>
        sum + getSalePaidAmount(sale),
      0
    );

    const totalRemaining = sales.reduce(
      (sum, sale) =>
        sum + getSaleBalance(sale),
      0
    );

    return res.status(200).json({
      success: true,
      customer,

      summary: {
        totalPurchases: roundAmount(totalPurchases),
        totalPaid: roundAmount(totalPaid),
        outstandingBalance: roundAmount(totalRemaining),
        totalSales: sales.length,
        totalPayments: payments.length,
      },

      sales,
      paymentHistory: payments,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// RECEIVE CUSTOMER PAYMENT
// Saves payment history and adjusts oldest sale first
// ============================================

export const receiveCustomerPayment = async (req, res) => {
  let session;

  try {
    const { id } = req.params;

    const {
      amount,
      note = "",
      paymentMethod = "Cash",
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
    }

    const numericAmount = Number(amount);
    const paymentAmount = roundAmount(amount);

    if (
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0 ||
      paymentAmount <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid payment amount",
      });
    }

    if (!["Cash", "Card"].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Payment method must be Cash or Card",
      });
    }

    session = await mongoose.startSession();

    let responseData = null;

    await session.withTransaction(async () => {
      const customer = await Customer.findById(id).session(
        session
      );

      if (!customer) {
        const error = new Error("Customer not found");
        error.statusCode = 404;
        throw error;
      }

      // Find sales by customerId, with old phone fallback
      const customerSales = await Sale.find(
        getCustomerSalesFilter(customer)
      )
        .sort({ createdAt: 1 })
        .session(session);

      const unpaidSales = customerSales.filter(
        (sale) => getSaleBalance(sale) > 0
      );

      const currentBalance = roundAmount(
        unpaidSales.reduce(
          (sum, sale) =>
            sum + getSaleBalance(sale),
          0
        )
      );

      if (currentBalance <= 0) {
        const error = new Error(
          "This customer has no outstanding udhar"
        );
        error.statusCode = 400;
        throw error;
      }

      if (paymentAmount > currentBalance) {
        const error = new Error(
          `Maximum outstanding balance is Rs. ${currentBalance}`
        );
        error.statusCode = 400;
        throw error;
      }

      let remainingPayment = paymentAmount;

      const allocations = [];
      const updatedSales = [];

      // Apply payment to oldest unpaid sale first
      for (const sale of unpaidSales) {
        if (remainingPayment <= 0) break;

        const saleBalance = getSaleBalance(sale);

        const amountToApply = roundAmount(
          Math.min(saleBalance, remainingPayment)
        );

        sale.paidAmount = roundAmount(
          getSalePaidAmount(sale) + amountToApply
        );

        sale.remainingBalance = roundAmount(
          saleBalance - amountToApply
        );

        sale.paymentStatus =
          sale.remainingBalance <= 0
            ? "Paid"
            : "Partial";

        await sale.save({ session });

        allocations.push({
          sale: sale._id,
          amount: amountToApply,
        });

        updatedSales.push({
          invoice: sale.invoice,
          amountReceived: amountToApply,
          remainingBalance: sale.remainingBalance,
          paymentStatus: sale.paymentStatus,
        });

        remainingPayment = roundAmount(
          remainingPayment - amountToApply
        );
      }

      // Save permanent payment history
      const [paymentRecord] = await CustomerPayment.create(
        [
          {
            customer: customer._id,
            amount: paymentAmount,
            note: String(note || "").trim(),
            paymentMethod,
            allocations,
          },
        ],
        { session }
      );

      // Update customer account totals
      customer.totalPaidAmount = roundAmount(
        Number(customer.totalPaidAmount || 0) +
          paymentAmount
      );

      customer.outstandingBalance = roundAmount(
        Math.max(0, currentBalance - paymentAmount)
      );

      await customer.save({ session });

      responseData = {
        customer: {
          id: customer._id,
          name: customer.name,
          phone: customer.phone,
        },

        payment: paymentRecord,

        summary: {
          previousBalance: currentBalance,
          paidNow: paymentAmount,
          remainingBalance: customer.outstandingBalance,
        },

        updatedSales,
      };
    });

    return res.status(200).json({
      success: true,
      message: "Customer payment received successfully",
      ...responseData,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

// ============================================
// UPDATE CUSTOMER
// ============================================

export const updateCustomer = async (req, res) => {
  try {
    const { name, phone, email, address } = req.body;

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
    }

    if (
      typeof name !== "string" ||
      typeof phone !== "string" ||
      !name.trim() ||
      !phone.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Customer name and phone are required",
      });
    }

    const cleanPhone = phone.trim();

    const existingCustomer = await Customer.findOne({
      phone: cleanPhone,
      _id: { $ne: req.params.id },
    });

    if (existingCustomer) {
      return res.status(409).json({
        success: false,
        message:
          "Phone number already belongs to another customer",
      });
    }

    const currentCustomer = await Customer.findById(
      req.params.id
    );

    if (!currentCustomer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    // Do not change phone if customer has sale records
    if (cleanPhone !== currentCustomer.phone) {
      const hasSales = await Sale.exists(
        getCustomerSalesFilter(currentCustomer)
      );

      if (hasSales) {
        return res.status(400).json({
          success: false,
          message:
            "Phone number cannot be changed because this customer has sale records",
        });
      }

      const hasPayments = await CustomerPayment.exists({
        customer: currentCustomer._id,
      });

      if (hasPayments) {
        return res.status(400).json({
          success: false,
          message:
            "Phone number cannot be changed because this customer has payment history",
        });
      }
    }

    currentCustomer.name = name.trim();
    currentCustomer.phone = cleanPhone;
    currentCustomer.email = email || "";
    currentCustomer.address = address || "";

    await currentCustomer.save();

    return res.status(200).json({
      success: true,
      message: "Customer updated successfully",
      data: currentCustomer,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// DELETE CUSTOMER
// ============================================

export const deleteCustomer = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
    }

    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    const customerSales = await Sale.find(
      getCustomerSalesFilter(customer)
    );

    const hasUnpaidSale = customerSales.some(
      (sale) => getSaleBalance(sale) > 0
    );

    if (hasUnpaidSale) {
      return res.status(400).json({
        success: false,
        message:
          "Customer cannot be deleted while udhar is remaining",
      });
    }

    const hasPaymentHistory = await CustomerPayment.exists({
      customer: customer._id,
    });

    if (hasPaymentHistory) {
      return res.status(400).json({
        success: false,
        message:
          "Customer cannot be deleted because payment history exists",
      });
    }

    if (customerSales.length > 0) {
      return res.status(400).json({
        success: false,
        message:
          "Customer cannot be deleted because sale history exists",
      });
    }

    await Customer.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      success: true,
      message: "Customer deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
