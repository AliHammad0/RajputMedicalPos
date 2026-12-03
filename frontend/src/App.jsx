
import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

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

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Login */}
        <Route path="/login" element={<Login />} />

        {/* Protected Admin Dashboard */}
        <Route element={<ProtectedRoute adminOnly={true} />}>
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/medicines" element={<Medicines />} />
            <Route path="/customers" element={<Customers />} />

            {/* Customer Khata */}
            <Route
              path="/customer-ledger/:id"
              element={<CustomerLedger />}
            />

            <Route path="/suppliers" element={<Suppliers />} />
            <Route path="/sales" element={<Sales />} />
            <Route path="/purchases" element={<Purchases />} />
            <Route path="/categories" element={<Categories />} />
            <Route path="/sales-history" element={<SalesHistory />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/reports" element={<Reports />} />
            <Route
              path="/supplier-ledger"
              element={<SupplierLedger />}
            />
          </Route>
        </Route>

        {/* Unknown URL */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
