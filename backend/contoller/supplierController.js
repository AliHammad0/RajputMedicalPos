
import mongoose from "mongoose";
import Supplier from "../model/Supplier.js";
import Purchase from "../model/Purchase.js";
import SupplierPayment from "../model/SupplierPayment.js";

// ============================================
// ADD SUPPLIER
// ============================================

export const addSupplier = async (req, res) => {
  try {
    const { name, contact, phone, email, address, products } = req.body;

    if (
      !name?.trim() ||
      !contact?.trim() ||
      !phone?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, contact and phone are required",
      });
    }

    const productCount =
      products === undefined || products === ""
        ? 0
        : Number(products);

    if (
      !Number.isInteger(productCount) ||
      productCount < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Products must be a valid non-negative number",
      });
    }

    const supplier = await Supplier.create({
      name: name.trim(),
      contact: contact.trim(),
      phone: phone.trim(),
      email: email?.trim() || "",
      address: address?.trim() || "",
      products: productCount,
    });

    return res.status(201).json({
      success: true,
      message: "Supplier added successfully",
      data: supplier,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// GET ALL SUPPLIERS
// ============================================

export const getSuppliers = async (req, res) => {
  try {
    const suppliers = await Supplier.find().sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: suppliers.length,
      data: suppliers,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// GET SINGLE SUPPLIER
// ============================================

export const getSupplierById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid supplier ID",
      });
    }

    const supplier = await Supplier.findById(id);

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: supplier,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// UPDATE SUPPLIER
// ============================================

export const updateSupplier = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid supplier ID",
      });
    }

    const allowedFields = [
      "name",
      "contact",
      "phone",
      "email",
      "address",
      "products",
    ];

    const updateData = {};

    for (const field of allowedFields) {
      if (req.body[field] === undefined) {
        continue;
      }

      if (field === "products") {
        const productCount = Number(req.body[field]);

        if (
          !Number.isInteger(productCount) ||
          productCount < 0
        ) {
          return res.status(400).json({
            success: false,
            message: "Products must be a valid non-negative number",
          });
        }

        updateData.products = productCount;
      } else if (
        ["name", "contact", "phone"].includes(field)
      ) {
        if (
          typeof req.body[field] !== "string" ||
          !req.body[field].trim()
        ) {
          return res.status(400).json({
            success: false,
            message: `${field} is required`,
          });
        }

        updateData[field] = req.body[field].trim();
      } else {
        updateData[field] =
          typeof req.body[field] === "string"
            ? req.body[field].trim()
            : req.body[field];
      }
    }

    const supplier = await Supplier.findByIdAndUpdate(
      id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Supplier updated successfully",
      data: supplier,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================
// DELETE SUPPLIER
// ============================================

export const deleteSupplier = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid supplier ID",
      });
    }

    const supplier = await Supplier.findById(id);

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found",
      });
    }

    // Check previous purchase records
    const existingPurchase = await Purchase.exists({
      supplier: id,
    });

    if (existingPurchase) {
      return res.status(400).json({
        success: false,
        message:
          "Cannot delete supplier because purchase history exists",
      });
    }

    // Check previous payment records
    const existingPayment = await SupplierPayment.exists({
      supplier: id,
    });

    if (existingPayment) {
      return res.status(400).json({
        success: false,
        message:
          "Cannot delete supplier because payment history exists",
      });
    }

    await Supplier.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Supplier deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
