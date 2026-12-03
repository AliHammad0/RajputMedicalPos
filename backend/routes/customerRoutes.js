
import express from "express";

import {
  addCustomer,
  getCustomers,
  getCustomerById,
  getCustomerLedger,
  receiveCustomerPayment,
  updateCustomer,
  deleteCustomer,
} from "../contoller/customerController.js";

const customerRoutes = express.Router();

// ADD CUSTOMER
customerRoutes.post("/", addCustomer);

// GET ALL CUSTOMERS
customerRoutes.get("/", getCustomers);

// GET CUSTOMER KHATA
customerRoutes.get("/:id/ledger", getCustomerLedger);

// RECEIVE UDHAAR PAYMENT
customerRoutes.post("/:id/payment", receiveCustomerPayment);

// GET SINGLE CUSTOMER
customerRoutes.get("/:id", getCustomerById);

// UPDATE CUSTOMER
customerRoutes.put("/:id", updateCustomer);

// DELETE CUSTOMER
customerRoutes.delete("/:id", deleteCustomer);

export default customerRoutes;
