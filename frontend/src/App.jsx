
import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";

import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Medicines from "./pages/Medicines";
import Customers from "./pages/Customers";
import CustomerLedger from "./pages/CustomerLedger";
import Suppliers from "./pages/Suppliers";
import Sales from "./pages/Sales";
import Purchases from "./pages/Purchases";
import Categories from "./pages/Categories";
import SalesHistory from "./pages/SalesHistory";
import Settings from "./pages/Settings";
import Reports from "./pages/Reports";
import SupplierLedger from "./pages/SupplierLedger";
import StaffManagement from "./pages/StaffManagement";
import BackupRestore from "./pages/BackupRestore";

const App = () => {
  return (
    <BrowserRouter>
      <Routes>

        {/* PUBLIC LOGIN */}
        <Route path="/login" element={<Login />} />

        {/* ================================= */}
        {/* ADMIN + STAFF COMMON ACCESS */}
        {/* ================================= */}

        <Route
          element={
            <ProtectedRoute allowedRoles={["admin", "staff"]} />
          }
        >
          <Route element={<Layout />}>

            {/* Point of Sale */}
            <Route
              path="/sales"
              element={<Sales />}
            />

            {/* Customers */}
            <Route
              path="/customers"
              element={<Customers />}
            />

            {/* Sales History */}
            <Route
              path="/sales-history"
              element={<SalesHistory />}
            />

            {/* Purchases - Admin + Staff */}
            <Route
              path="/purchases"
              element={<Purchases />}
            />

          </Route>
        </Route>

        {/* ================================= */}
        {/* ADMIN ONLY ACCESS */}
        {/* ================================= */}

        <Route
          element={
            <ProtectedRoute adminOnly={true} />
          }
        >
          <Route element={<Layout />}>

            {/* Dashboard */}
            <Route
              path="/"
              element={<Dashboard />}
            />

            {/* Medicines */}
            <Route
              path="/medicines"
              element={<Medicines />}
            />

            {/* Customer Ledger */}
            <Route
              path="/customer-ledger/:id"
              element={<CustomerLedger />}
            />

            {/* Suppliers */}
            <Route
              path="/suppliers"
              element={<Suppliers />}
            />

            {/* Categories */}
            <Route
              path="/categories"
              element={<Categories />}
            />

            {/* Settings */}
            <Route
              path="/settings"
              element={<Settings />}
            />

            {/* Reports */}
            <Route
              path="/reports"
              element={<Reports />}
            />

            {/* Supplier Ledger */}
            <Route
              path="/supplier-ledger"
              element={<SupplierLedger />}
            />

            {/* Staff Management */}
            <Route
              path="/staff-management"
              element={<StaffManagement />}
            />

            {/* Backup & Restore */}
            <Route
              path="/backup-restore"
              element={<BackupRestore />}
            />

          </Route>
        </Route>

        {/* UNKNOWN URL */}
        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
};

export default App;
