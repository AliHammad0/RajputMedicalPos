
import React, { useEffect, useMemo, useState } from "react";

import {
  Truck,
  Search,
  ArrowLeft,
  Package,
  Receipt,
  Wallet,
  CalendarDays,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  UserRound,
  Phone,
  MapPin,
  ChevronRight,
  BookOpen,
} from "lucide-react";

const SUPPLIERS_API = "https://rajputmedicalpos-backend.vercel.app/api/suppliers";
const PURCHASES_API = "https://rajputmedicalpos-backend.vercel.app/api/purchases";

const formatPrice = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-PK")}`;

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-PK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const SupplierLedger = () => {
  const [suppliers, setSuppliers] = useState([]);
  const [purchases, setPurchases] = useState([]);

  const [selectedSupplier, setSelectedSupplier] = useState(null);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // FETCH DATA
  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [supplierResponse, purchaseResponse] = await Promise.all([
        fetch(SUPPLIERS_API),
        fetch(PURCHASES_API),
      ]);

      const supplierResult = await supplierResponse.json();
      const purchaseResult = await purchaseResponse.json();

      if (!supplierResponse.ok) {
        throw new Error(
          supplierResult.message || "Suppliers could not be loaded"
        );
      }

      if (!purchaseResponse.ok) {
        throw new Error(
          purchaseResult.message || "Purchases could not be loaded"
        );
      }

      setSuppliers(supplierResult.data || []);
      setPurchases(purchaseResult.data || []);
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // SUPPLIER ID HELPER
  const getSupplierId = (supplier) => {
    if (!supplier) return "";

    if (typeof supplier === "object") {
      return String(supplier._id || supplier.id || "");
    }

    return String(supplier);
  };

  // SUPPLIER PURCHASES
  const getSupplierPurchases = (supplier) => {
    const supplierId = getSupplierId(supplier);

    return purchases.filter((purchase) => {
      const purchaseSupplierId = getSupplierId(purchase.supplier);

      return purchaseSupplierId === supplierId;
    });
  };

  // SUPPLIER TOTALS
  const getSupplierStats = (supplier) => {
    const supplierPurchases = getSupplierPurchases(supplier);

    const totalAmount = supplierPurchases.reduce(
      (sum, purchase) => sum + Number(purchase.total || 0),
      0
    );

    const totalUnits = supplierPurchases.reduce(
      (sum, purchase) =>
        sum +
        (purchase.items || []).reduce(
          (itemSum, item) =>
            itemSum + Number(item.quantity || 0),
          0
        ),
      0
    );

    return {
      purchases: supplierPurchases.length,
      totalAmount,
      totalUnits,
    };
  };

  // FILTER SUPPLIERS
  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((supplier) => {
      const text = [
        supplier.name,
        supplier.phone,
        supplier.email,
        supplier.address,
      ]
        .join(" ")
        .toLowerCase();

      return text.includes(search.toLowerCase());
    });
  }, [suppliers, search]);

  // SELECTED SUPPLIER PURCHASES
  const selectedPurchases = selectedSupplier
    ? getSupplierPurchases(selectedSupplier)
    : [];

  // SELECTED SUPPLIER TOTAL
  const selectedTotal = selectedPurchases.reduce(
    (sum, purchase) => sum + Number(purchase.total || 0),
    0
  );

  const selectedUnits = selectedPurchases.reduce(
    (sum, purchase) =>
      sum +
      (purchase.items || []).reduce(
        (itemSum, item) =>
          itemSum + Number(item.quantity || 0),
        0
      ),
    0
  );

  // ALL SUPPLIER PURCHASE TOTAL
  const allPurchasesTotal = purchases.reduce(
    (sum, purchase) => sum + Number(purchase.total || 0),
    0
  );

  const allUnits = purchases.reduce(
    (sum, purchase) =>
      sum +
      (purchase.items || []).reduce(
        (itemSum, item) =>
          itemSum + Number(item.quantity || 0),
        0
      ),
    0
  );

  return (
    <div className="space-y-6">

      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-emerald-100 p-2.5 text-[#153b35]">
              <BookOpen size={23} />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-[#153b35]">
                Supplier Ledger
              </h1>

              <p className="mt-1 text-sm text-gray-500">
                Complete supplier purchase history and records.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* ERROR */}
      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} />
          {error}
        </div>
      )}

      {/* SELECTED SUPPLIER DETAIL */}
      {selectedSupplier ? (
        <div className="space-y-6">

          {/* BACK BUTTON */}
          <button
            onClick={() => setSelectedSupplier(null)}
            className="flex items-center gap-2 text-sm font-semibold text-[#153b35] transition hover:text-emerald-600"
          >
            <ArrowLeft size={19} />
            Back to Suppliers
          </button>

          {/* SUPPLIER PROFILE */}
          <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">

            <div className="bg-[#153b35] p-6 text-white">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">

                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10">
                    <Truck size={32} />
                  </div>

                  <div>
                    <p className="text-sm text-emerald-200">
                      Supplier Profile
                    </p>

                    <h2 className="mt-1 text-2xl font-bold">
                      {selectedSupplier.name}
                    </h2>

                    <p className="mt-1 text-sm text-gray-300">
                      Supplier ID: {selectedSupplier._id}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 text-sm text-gray-200">

                  {selectedSupplier.phone && (
                    <div className="flex items-center gap-2">
                      <Phone size={16} />
                      {selectedSupplier.phone}
                    </div>
                  )}

                  {selectedSupplier.address && (
                    <div className="flex items-center gap-2">
                      <MapPin size={16} />
                      {selectedSupplier.address}
                    </div>
                  )}

                </div>
              </div>
            </div>

            {/* SUPPLIER STATS */}
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">

              <div className="rounded-xl bg-blue-50 p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-blue-700">
                    Total Purchases
                  </p>
                  <Receipt className="text-blue-600" size={22} />
                </div>

                <h3 className="mt-3 text-2xl font-bold text-blue-900">
                  {selectedPurchases.length}
                </h3>
              </div>

              <div className="rounded-xl bg-emerald-50 p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-emerald-700">
                    Total Purchase Amount
                  </p>
                  <Wallet className="text-emerald-600" size={22} />
                </div>

                <h3 className="mt-3 text-2xl font-bold text-emerald-900">
                  {formatPrice(selectedTotal)}
                </h3>
              </div>

              <div className="rounded-xl bg-orange-50 p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-orange-700">
                    Total Medicine Units
                  </p>
                  <Package className="text-orange-600" size={22} />
                </div>

                <h3 className="mt-3 text-2xl font-bold text-orange-900">
                  {selectedUnits.toLocaleString("en-PK")}
                </h3>
              </div>

            </div>
          </div>

          {/* PURCHASE HISTORY */}
          <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">

            <div className="border-b border-gray-100 p-5">
              <h2 className="font-bold text-gray-800">
                Complete Purchase History
              </h2>

              <p className="mt-1 text-xs text-gray-500">
                Every purchase made from this supplier.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left">

                <thead className="bg-gray-50">
                  <tr className="text-xs uppercase tracking-wider text-gray-500">
                    <th className="px-5 py-4">Invoice</th>
                    <th className="px-5 py-4">Medicine</th>
                    <th className="px-5 py-4">Quantity</th>
                    <th className="px-5 py-4">Unit Price</th>
                    <th className="px-5 py-4">Subtotal</th>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4">Payment</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">

                  {selectedPurchases.length > 0 ? (
                    selectedPurchases.flatMap((purchase) =>
                      (purchase.items || []).map((item, index) => (
                        <tr
                          key={`${purchase._id}-${index}`}
                          className="text-sm transition hover:bg-gray-50"
                        >
                          <td className="px-5 py-4 font-semibold text-[#153b35]">
                            {purchase.invoice || "—"}
                          </td>

                          <td className="px-5 py-4 font-medium text-gray-800">
                            {item.name ||
                              item.medicine?.name ||
                              "Unknown Medicine"}
                          </td>

                          <td className="px-5 py-4 text-gray-600">
                            {item.quantity}
                          </td>

                          <td className="px-5 py-4 text-gray-600">
                            {formatPrice(item.purchasePrice)}
                          </td>

                          <td className="px-5 py-4 font-semibold text-gray-800">
                            {formatPrice(
                              item.subtotal ??
                              Number(item.quantity) *
                                Number(item.purchasePrice)
                            )}
                          </td>

                          <td className="px-5 py-4 text-gray-500">
                            {formatDate(purchase.date)}
                          </td>

                          <td className="px-5 py-4">
                            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                              {purchase.payment || "—"}
                            </span>
                          </td>
                        </tr>
                      ))
                    )
                  ) : (
                    <tr>
                      <td
                        colSpan="7"
                        className="px-5 py-14 text-center text-gray-500"
                      >
                        <Package
                          size={32}
                          className="mx-auto mb-3 text-gray-300"
                        />

                        No purchase history found for this supplier.
                      </td>
                    </tr>
                  )}

                </tbody>
              </table>
            </div>

            <div className="flex flex-col justify-between gap-2 border-t border-gray-100 bg-gray-50 p-5 sm:flex-row">
              <span className="text-sm font-semibold text-gray-600">
                Total Purchase Amount
              </span>

              <span className="text-xl font-bold text-[#153b35]">
                {formatPrice(selectedTotal)}
              </span>
            </div>

          </div>
        </div>
      ) : (

        <>
          {/* OVERALL STATS */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">
                  Total Suppliers
                </p>
                <Truck className="text-blue-600" size={23} />
              </div>

              <h2 className="mt-3 text-2xl font-bold text-gray-800">
                {loading ? "..." : suppliers.length}
              </h2>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">
                  Total Purchases
                </p>
                <Receipt className="text-emerald-600" size={23} />
              </div>

              <h2 className="mt-3 text-2xl font-bold text-gray-800">
                {loading ? "..." : purchases.length}
              </h2>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">
                  Total Purchase Amount
                </p>
                <Wallet className="text-orange-600" size={23} />
              </div>

              <h2 className="mt-3 text-2xl font-bold text-gray-800">
                {loading ? "..." : formatPrice(allPurchasesTotal)}
              </h2>
            </div>

          </div>

          {/* SUPPLIER LIST */}
          <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">

            <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center">

              <div>
                <h2 className="font-bold text-gray-800">
                  All Suppliers
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  Select a supplier to view their complete history.
                </p>
              </div>

              <div className="relative w-full sm:max-w-xs">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search supplier..."
                  className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-500"
                />
              </div>

            </div>

            <div className="divide-y divide-gray-100">

              {loading ? (
                <div className="py-16 text-center">
                  <LoaderCircle
                    size={32}
                    className="mx-auto animate-spin text-[#153b35]"
                  />

                  <p className="mt-3 text-sm text-gray-500">
                    Loading supplier records...
                  </p>
                </div>
              ) : filteredSuppliers.length > 0 ? (

                filteredSuppliers.map((supplier) => {
                  const stats = getSupplierStats(supplier);

                  return (
                    <button
                      key={supplier._id}
                      onClick={() => setSelectedSupplier(supplier)}
                      className="group flex w-full flex-col gap-4 p-5 text-left transition hover:bg-emerald-50/40 sm:flex-row sm:items-center sm:justify-between"
                    >

                      <div className="flex items-center gap-4">

                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#153b35] transition group-hover:bg-emerald-100">
                          <Truck size={23} />
                        </div>

                        <div>
                          <h3 className="font-bold text-gray-800 transition group-hover:text-emerald-700">
                            {supplier.name}
                          </h3>

                          <div className="mt-1 flex flex-wrap gap-3 text-xs text-gray-500">

                            {supplier.phone && (
                              <span className="flex items-center gap-1">
                                <Phone size={13} />
                                {supplier.phone}
                              </span>
                            )}

                            {supplier.address && (
                              <span className="flex items-center gap-1">
                                <MapPin size={13} />
                                {supplier.address}
                              </span>
                            )}

                          </div>
                        </div>

                      </div>

                      <div className="flex flex-wrap items-center gap-5 sm:gap-8">

                        <div>
                          <p className="text-xs text-gray-400">
                            Purchases
                          </p>

                          <p className="mt-1 font-bold text-gray-800">
                            {stats.purchases}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-400">
                            Total Amount
                          </p>

                          <p className="mt-1 font-bold text-[#153b35]">
                            {formatPrice(stats.totalAmount)}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                          View History
                          <ChevronRight
                            size={19}
                            className="transition group-hover:translate-x-1"
                          />
                        </div>

                      </div>

                    </button>
                  );
                })

              ) : (
                <div className="py-16 text-center">
                  <UserRound
                    size={36}
                    className="mx-auto text-gray-300"
                  />

                  <h3 className="mt-3 font-semibold text-gray-700">
                    No suppliers found
                  </h3>

                  <p className="mt-1 text-sm text-gray-400">
                    Add a supplier first or change your search.
                  </p>
                </div>
              )}

            </div>
          </div>
        </>
      )}

    </div>
  );
};

export default SupplierLedger;
