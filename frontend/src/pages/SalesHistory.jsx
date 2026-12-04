
import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  ShoppingCart,
  Banknote,
  Package,
  Eye,
  Trash2,
  X,
  CreditCard,
  RefreshCw,
  RotateCcw,
  AlertCircle,
  CheckCircle,
  LoaderCircle,
  Wallet,
} from "lucide-react";

const API_URL = "https://rajputmedicalpos-backend.vercel.app/api/sales";

const formatPrice = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-PK")}`;

const getMedicineId = (medicine) => {
  if (!medicine) return "";
  if (typeof medicine === "string") return medicine;
  return medicine._id || medicine.id || "";
};

const getMedicineImage = (item) => {
  const medicine = item?.medicine && typeof item.medicine === "object"
    ? item.medicine
    : null;

  const rawImage =
    item?.image ||
    item?.imageUrl ||
    medicine?.image ||
    medicine?.imageUrl ||
    (Array.isArray(medicine?.images) ? medicine.images[0] : "");

  const imageValue =
    typeof rawImage === "string"
      ? rawImage
      : rawImage?.url || rawImage?.secure_url || "";

  if (!imageValue) return "";

  if (/^https?:\/\//i.test(imageValue) || imageValue.startsWith("data:")) {
    return imageValue;
  }

  return `http://localhost:8080/${imageValue.replace(/^\/+/, "")}`;
};

const SalesHistory = () => {
  const [sales, setSales] = useState([]);
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("All");

  const [selectedSale, setSelectedSale] = useState(null);
  const [refundSale, setRefundSale] = useState(null);

  const [refundQuantities, setRefundQuantities] = useState({});
  const [refundMethod, setRefundMethod] = useState("Cash");
  const [refundReason, setRefundReason] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [deletingId, setDeletingId] = useState(null);
  const [refundLoading, setRefundLoading] = useState(false);

  // ============================================
  // FETCH SALES
  // ============================================

  const fetchSales = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to fetch sales.");
      }

      const salesData = Array.isArray(result.sales)
        ? result.sales
        : Array.isArray(result.data)
        ? result.data
        : [];

      setSales(salesData);

      // Keep opened receipt updated after refresh
      if (selectedSale?._id) {
        const updated = salesData.find(
          (sale) => sale._id === selectedSale._id
        );
        if (updated) setSelectedSale(updated);
      }

      if (refundSale?._id) {
        const updated = salesData.find(
          (sale) => sale._id === refundSale._id
        );
        if (updated) setRefundSale(updated);
      }
    } catch (err) {
      setError(err.message || "Unable to load sales.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSales();
  }, []);

  // ============================================
  // STATISTICS
  // ============================================

  const totalRevenue = sales.reduce(
    (sum, sale) => sum + Number(sale.total || 0),
    0
  );

  const totalItems = sales.reduce(
    (sum, sale) =>
      sum +
      (sale.items || []).reduce(
        (itemSum, item) => itemSum + Number(item.quantity || 0),
        0
      ),
    0
  );

  const totalRefunds = sales.reduce(
    (sum, sale) => sum + Number(sale.refundedAmount || 0),
    0
  );

  // ============================================
  // SEARCH AND FILTER
  // ============================================

  const filteredSales = sales.filter((sale) => {
    const matchesSearch = `${sale.invoice || ""} ${
      sale.customer || ""
    }`
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesPayment =
      paymentFilter === "All" || sale.payment === paymentFilter;

    return matchesSearch && matchesPayment;
  });

  // ============================================
  // DATE FORMAT
  // ============================================

  const formatDate = (sale) => {
    if (sale.date) return sale.date;

    if (sale.createdAt) {
      return new Date(sale.createdAt).toLocaleDateString("en-PK");
    }

    return "N/A";
  };

  // ============================================
  // REFUND HELPERS
  // ============================================

  const getRefundableQuantity = (item) => {
    return Math.max(
      0,
      Number(item.quantity || 0) - Number(item.refundedQuantity || 0)
    );
  };

  const getRefundableItems = (sale) => {
    return (sale?.items || [])
      .map((item, index) => ({
        ...item,
        originalIndex: index,
        medicineId: getMedicineId(item.medicine),
        refundableQuantity: getRefundableQuantity(item),
      }))
      .filter(
        (item) =>
          item.refundableQuantity > 0 && Boolean(item.medicineId)
      );
  };

  const getEstimatedRefund = (sale, item, quantity) => {
    const originalQuantity = Number(item.quantity || 0);
    const refundedQuantity = Number(item.refundedQuantity || 0);

    const remainingQuantity = Math.max(
      0,
      originalQuantity - refundedQuantity
    );

    const selectedQuantity = Math.min(
      Number(quantity || 0),
      remainingQuantity
    );

    if (!selectedQuantity || !originalQuantity) return 0;

    const itemSubtotal = Number(
      item.netSaleAmount ??
        item.subtotal ??
        originalQuantity * Number(item.price || 0)
    );

    const alreadyRefunded = Number(item.refundedAmount || 0);

    const remainingAmount = Math.max(
      0,
      itemSubtotal - alreadyRefunded
    );

    if (selectedQuantity === remainingQuantity) {
      return remainingAmount;
    }

    return (
      (remainingAmount / remainingQuantity) * selectedQuantity
    );
  };

  const estimatedRefundTotal = useMemo(() => {
    if (!refundSale) return 0;

    return getRefundableItems(refundSale).reduce(
      (sum, item) =>
        sum +
        getEstimatedRefund(
          refundSale,
          item,
          refundQuantities[item.originalIndex]
        ),
      0
    );
  }, [refundSale, refundQuantities]);

  // ============================================
  // OPEN REFUND MODAL
  // ============================================

  const openRefundModal = (sale) => {
    setRefundSale(sale);
    setRefundQuantities({});
    setRefundMethod("Cash");
    setRefundReason("");
    setError("");
    setSuccess("");
  };

  const closeRefundModal = () => {
    if (refundLoading) return;

    setRefundSale(null);
    setRefundQuantities({});
    setRefundReason("");
    setRefundMethod("Cash");
  };

  const updateRefundQuantity = (index, value, maxQuantity) => {
    const quantity = Math.max(
      0,
      Math.min(Number(value || 0), maxQuantity)
    );

    setRefundQuantities((previous) => ({
      ...previous,
      [index]: quantity,
    }));
  };

  // ============================================
  // PROCESS REFUND
  // ============================================

  const processRefund = async (event) => {
    event.preventDefault();

    if (!refundSale) return;

    const selectedItems = getRefundableItems(refundSale)
      .map((item) => ({
        medicine: item.medicineId,
        quantity: Number(
          refundQuantities[item.originalIndex] || 0
        ),
      }))
      .filter((item) => item.quantity > 0);

    if (selectedItems.length === 0) {
      setError("Please select at least one medicine quantity.");
      return;
    }

    if (!["Cash", "Card"].includes(refundMethod)) {
      setError("Please select a valid refund method.");
      return;
    }

    const confirmed = window.confirm(
      `Confirm refund of approximately ${formatPrice(
        estimatedRefundTotal
      )}? Medicine stock will be restored.`
    );

    if (!confirmed) return;

    try {
      setRefundLoading(true);
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_URL}/${refundSale._id}/refund`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            items: selectedItems,
            refundMethod,
            reason: refundReason.trim(),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Refund failed.");
      }

      setSuccess(
        result.message || "Refund processed successfully."
      );

      setRefundSale(null);
      setRefundQuantities({});
      setRefundReason("");

      await fetchSales();
    } catch (err) {
      setError(err.message || "Unable to process refund.");
    } finally {
      setRefundLoading(false);
    }
  };

  // ============================================
  // DELETE SALE
  // ============================================

  const deleteSale = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this sale?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      setError("");
      setSuccess("");

      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to delete sale.");
      }

      setSales((previous) =>
        previous.filter((sale) => sale._id !== id)
      );

      if (selectedSale?._id === id) {
        setSelectedSale(null);
      }

      setSuccess("Sale deleted successfully.");
    } catch (err) {
      setError(err.message || "Unable to delete sale.");
    } finally {
      setDeletingId(null);
    }
  };

  // ============================================
  // STATUS BADGE
  // ============================================

  const getRefundStatus = (sale) => {
    if (sale.refundStatus === "Full") {
      return "Fully Refunded";
    }

    if (sale.refundStatus === "Partial") {
      return "Partially Refunded";
    }

    return "Not Refunded";
  };

  return (
    <div className="min-h-screen bg-[#f5f7f8] p-4 font-[Arial] sm:p-6 lg:p-8">

      {/* HEADER */}
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#153b35]">
            Sales History
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Track sales, receipts and customer refunds.
          </p>
        </div>

        <button
          onClick={fetchSales}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#153b35] transition hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {/* MESSAGES */}
      {error && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>

          <button onClick={() => setError("")}>
            <X size={18} />
          </button>
        </div>
      )}

      {success && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <div className="flex items-center gap-2">
            <CheckCircle size={18} />
            <span>{success}</span>
          </div>

          <button onClick={() => setSuccess("")}>
            <X size={18} />
          </button>
        </div>
      )}

      {/* STATISTICS */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Sales</p>
              <h2 className="mt-2 text-2xl font-bold text-gray-800">
                {sales.length}
              </h2>
            </div>

            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <ShoppingCart size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Revenue</p>
              <h2 className="mt-2 text-xl font-bold text-gray-800">
                {formatPrice(totalRevenue)}
              </h2>
            </div>

            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
              <Banknote size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Items Sold</p>
              <h2 className="mt-2 text-2xl font-bold text-gray-800">
                {totalItems}
              </h2>
            </div>

            <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
              <Package size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Refunded</p>
              <h2 className="mt-2 text-xl font-bold text-red-600">
                {formatPrice(totalRefunds)}
              </h2>
            </div>

            <div className="rounded-xl bg-red-50 p-3 text-red-600">
              <RotateCcw size={23} />
            </div>
          </div>
        </div>
      </div>

      {/* SALES TABLE */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">

        <div className="flex flex-col gap-4 border-b border-gray-100 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-bold text-gray-800">
              All Transactions
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Complete record of sales and refunds.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search invoice or customer..."
                className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-emerald-500 sm:w-64"
              />
            </div>

            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-emerald-500"
            >
              <option value="All">All Payments</option>
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
              <option value="Udhar">Udhar</option>
              <option value="Partial">Partial</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left">
            <thead className="bg-gray-50">
              <tr className="text-xs uppercase tracking-wider text-gray-500">
                <th className="px-5 py-4">Invoice</th>
                <th className="px-5 py-4">Customer</th>
                <th className="px-5 py-4">Items</th>
                <th className="px-5 py-4">Total Amount</th>
                <th className="px-5 py-4">Payment</th>
                <th className="px-5 py-4">Date</th>
                <th className="px-5 py-4">Refund Status</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td
                    colSpan="8"
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    Loading sales...
                  </td>
                </tr>
              ) : filteredSales.length > 0 ? (
                filteredSales.map((sale) => (
                  <tr
                    key={sale._id}
                    className="text-sm transition hover:bg-gray-50"
                  >
                    <td className="px-5 py-4 font-semibold text-[#153b35]">
                      {sale.invoice || "N/A"}
                    </td>

                    <td className="px-5 py-4 font-medium text-gray-700">
                      {sale.customer || "Walk-in Customer"}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {(sale.items || []).reduce(
                        (sum, item) =>
                          sum + Number(item.quantity || 0),
                        0
                      )}
                    </td>

                    <td className="px-5 py-4 font-bold text-gray-800">
                      {formatPrice(sale.total)}
                      {Number(sale.refundedAmount || 0) > 0 && (
                        <p className="mt-1 text-xs font-medium text-red-500">
                          Refunded: {formatPrice(sale.refundedAmount)}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <span className="flex items-center gap-2 text-gray-600">
                        {sale.payment === "Cash" ? (
                          <Banknote size={16} />
                        ) : (
                          <CreditCard size={16} />
                        )}
                        {sale.payment || "N/A"}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-gray-500">
                      {formatDate(sale)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          sale.refundStatus === "Full"
                            ? "bg-red-50 text-red-700"
                            : sale.refundStatus === "Partial"
                            ? "bg-orange-50 text-orange-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {getRefundStatus(sale)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">

                        <button
                          onClick={() => setSelectedSale(sale)}
                          className="rounded-lg p-2 text-blue-600 transition hover:bg-blue-50"
                          title="View receipt"
                        >
                          <Eye size={17} />
                        </button>

                        {sale.status !== "Cancelled" &&
                          sale.refundStatus !== "Full" &&
                          getRefundableItems(sale).length > 0 && (
                            <button
                              onClick={() => openRefundModal(sale)}
                              className="rounded-lg p-2 text-orange-600 transition hover:bg-orange-50"
                              title="Refund sale"
                            >
                              <RotateCcw size={17} />
                            </button>
                          )}

                        <button
                          onClick={() => deleteSale(sale._id)}
                          disabled={deletingId === sale._id}
                          className="rounded-lg p-2 text-red-500 transition hover:bg-red-50 disabled:opacity-40"
                          title="Delete sale"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan="8"
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    No sales found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================
          REFUND MODAL
      ======================================== */}

      {refundSale && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-3 sm:p-5">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">

            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white p-5">
              <div>
                <div className="flex items-center gap-2">
                  <div className="rounded-xl bg-orange-50 p-2 text-orange-600">
                    <RotateCcw size={20} />
                  </div>

                  <h2 className="text-xl font-bold text-[#153b35]">
                    Process Refund
                  </h2>
                </div>

                <p className="mt-2 text-xs text-gray-500">
                  Invoice: {refundSale.invoice || "N/A"}
                </p>
              </div>

              <button
                onClick={closeRefundModal}
                disabled={refundLoading}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={processRefund} className="space-y-5 p-5">

              <div className="rounded-xl bg-gray-50 p-4">
                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-gray-500">Customer</span>
                  <span className="font-semibold text-gray-800">
                    {refundSale.customer || "Walk-in Customer"}
                  </span>
                </div>

                <div className="mt-3 flex justify-between gap-3 text-sm">
                  <span className="text-gray-500">Original Sale</span>
                  <span className="font-bold text-gray-800">
                    {formatPrice(refundSale.total)}
                  </span>
                </div>

                <div className="mt-3 flex justify-between gap-3 text-sm">
                  <span className="text-gray-500">Already Refunded</span>
                  <span className="font-semibold text-red-600">
                    {formatPrice(refundSale.refundedAmount)}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-bold text-gray-800">
                  Select Medicines and Quantities
                </h3>

                <div className="space-y-3">
                  {getRefundableItems(refundSale).map((item) => {
                    const quantity = Number(
                      refundQuantities[item.originalIndex] || 0
                    );

                    return (
                      <div
                        key={item.originalIndex}
                        className="rounded-xl border border-gray-200 p-4"
                      >
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                          <div>
                            <p className="font-semibold text-gray-800">
                              {item.name}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              Price: {formatPrice(item.price)}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              Sold: {item.quantity} | Already refunded:{" "}
                              {item.refundedQuantity || 0}
                            </p>

                            <p className="mt-1 text-xs font-semibold text-emerald-700">
                              Available to refund:{" "}
                              {item.refundableQuantity}
                            </p>
                          </div>

                          <div className="w-full sm:w-32">
                            <label className="mb-1 block text-xs font-semibold text-gray-500">
                              Refund Quantity
                            </label>

                            <input
                              type="number"
                              min="0"
                              max={item.refundableQuantity}
                              value={quantity || ""}
                              placeholder="0"
                              disabled={refundLoading}
                              onChange={(e) =>
                                updateRefundQuantity(
                                  item.originalIndex,
                                  e.target.value,
                                  item.refundableQuantity
                                )
                              }
                              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                            />
                          </div>
                        </div>

                        {quantity > 0 && (
                          <div className="mt-3 flex justify-between border-t border-gray-100 pt-3 text-sm">
                            <span className="text-gray-500">
                              Estimated refund
                            </span>

                            <span className="font-bold text-orange-600">
                              {formatPrice(
                                getEstimatedRefund(
                                  refundSale,
                                  item,
                                  quantity
                                )
                              )}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {getRefundableItems(refundSale).length === 0 && (
                    <div className="rounded-xl bg-gray-50 p-5 text-center text-sm text-gray-500">
                      No refundable medicines available.
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Refund Method
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRefundMethod("Cash")}
                    disabled={refundLoading}
                    className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition ${
                      refundMethod === "Cash"
                        ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                        : "border-gray-200 text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    <Banknote size={18} />
                    Cash
                  </button>

                  <button
                    type="button"
                    onClick={() => setRefundMethod("Card")}
                    disabled={refundLoading}
                    className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition ${
                      refundMethod === "Card"
                        ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                        : "border-gray-200 text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    <CreditCard size={18} />
                    Card
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Refund Reason
                </label>

                <textarea
                  rows="3"
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  disabled={refundLoading}
                  placeholder="Enter reason for refund..."
                  className="w-full resize-none rounded-xl border border-gray-200 p-3 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div className="rounded-xl border border-orange-100 bg-orange-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <Wallet size={18} />
                    Estimated Refund Total
                  </div>

                  <span className="text-xl font-bold text-orange-700">
                    {formatPrice(estimatedRefundTotal)}
                  </span>
                </div>

                <p className="mt-2 text-xs text-orange-700">
                  Final amount will be calculated by the server.
                  Selected medicine stock will be restored after a
                  successful refund.
                </p>
              </div>

              <div className="flex flex-col-reverse gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={closeRefundModal}
                  disabled={refundLoading}
                  className="flex-1 rounded-xl border border-gray-200 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    refundLoading ||
                    estimatedRefundTotal <= 0 ||
                    getRefundableItems(refundSale).length === 0
                  }
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#153b35] py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {refundLoading ? (
                    <>
                      <LoaderCircle size={18} className="animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <RotateCcw size={18} />
                      Confirm Refund
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================
          SALE RECEIPT MODAL
      ======================================== */}

      {selectedSale && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 font-[Arial] shadow-2xl">

            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-[#153b35]">
                  Sale Receipt
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  {selectedSale.invoice}
                </p>
              </div>

              <button
                onClick={() => setSelectedSale(null)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X size={22} />
              </button>
            </div>

            <div className="mb-5 space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-gray-500">Customer</span>
                <span className="text-right font-semibold">
                  {selectedSale.customer || "Walk-in Customer"}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-500">Invoice</span>
                <span className="font-semibold">
                  {selectedSale.invoice}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-500">Date</span>
                <span className="font-semibold">
                  {formatDate(selectedSale)}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-gray-500">Payment Method</span>
                <span className="font-semibold">
                  {selectedSale.payment}
                </span>
              </div>
            </div>

            <div className="mb-5 border-y border-dashed border-gray-200 py-4">
              <h3 className="mb-3 text-sm font-bold text-gray-800">
                Purchased Items
              </h3>

              {(selectedSale.items || []).map((item, index) => {
                const medicineImage = getMedicineImage(item);

                return (
                  <div
                    key={item._id || index}
                    className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-gray-100 p-3 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {medicineImage ? (
                        <img
                          src={medicineImage}
                          alt={item.name || "Medicine"}
                          onError={(event) => {
                            event.currentTarget.style.display = "none";
                          }}
                          className="h-16 w-16 shrink-0 rounded-lg border border-gray-100 bg-white object-contain p-1"
                        />
                      ) : (
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                          <Package size={25} />
                        </div>
                      )}

                      <div className="min-w-0">
                        <p className="break-words font-semibold text-gray-700">
                          {item.name}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {item.quantity} × {formatPrice(item.price)}
                        </p>

                        {Number(item.refundedQuantity || 0) > 0 && (
                          <p className="mt-1 text-xs font-semibold text-red-600">
                            Refunded: {item.refundedQuantity} units
                          </p>
                        )}
                      </div>
                    </div>

                    <span className="shrink-0 font-semibold text-gray-800">
                      {formatPrice(
                        Number(
                          item.subtotal ??
                            Number(item.quantity) * Number(item.price)
                        )
                      )}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mb-2 flex justify-between text-sm text-gray-600">
              <span>Subtotal</span>
              <span>
                {formatPrice(
                  selectedSale.subtotal ??
                    (selectedSale.items || []).reduce(
                      (sum, item) =>
                        sum +
                        Number(item.quantity || 0) *
                          Number(item.price || 0),
                      0
                    )
                )}
              </span>
            </div>

            {Number(selectedSale.discount || 0) > 0 && (
              <div className="mb-3 flex justify-between text-sm text-red-500">
                <span>Discount</span>
                <span>- {formatPrice(selectedSale.discount)}</span>
              </div>
            )}

            <div className="flex justify-between text-lg font-bold text-[#153b35]">
              <span>Total Amount</span>
              <span>{formatPrice(selectedSale.total)}</span>
            </div>

            {Number(selectedSale.refundedAmount || 0) > 0 && (
              <div className="mt-4 space-y-2 rounded-xl border border-red-100 bg-red-50 p-4">
                <div className="flex justify-between text-sm">
                  <span className="text-red-700">Refunded Amount</span>
                  <span className="font-bold text-red-700">
                    {formatPrice(selectedSale.refundedAmount)}
                  </span>
                </div>

                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Remaining Sale Value</span>
                  <span className="font-bold text-gray-800">
                    {formatPrice(
                      Number(selectedSale.total || 0) -
                        Number(selectedSale.refundedAmount || 0)
                    )}
                  </span>
                </div>
              </div>
            )}

            {/* REFUND HISTORY */}
            {(selectedSale.refunds || []).length > 0 && (
              <div className="mt-5 border-t border-dashed border-gray-200 pt-4">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-800">
                  <RotateCcw size={16} />
                  Refund History
                </h3>

                {(selectedSale.refunds || []).map((refund, index) => (
                  <div
                    key={refund._id || index}
                    className="mb-3 rounded-xl border border-gray-100 p-3"
                  >
                    <div className="flex justify-between gap-3 text-sm">
                      <span className="font-semibold text-gray-700">
                        {refund.refundNumber || `Refund ${index + 1}`}
                      </span>

                      <span className="font-bold text-red-600">
                        {formatPrice(refund.refundAmount)}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-gray-500">
                      Method: {refund.refundMethod || "N/A"}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      Quantity: {refund.totalQuantity || 0}
                    </p>

                    {refund.reason && (
                      <p className="mt-1 text-xs text-gray-500">
                        Reason: {refund.reason}
                      </p>
                    )}

                    {refund.processedAt && (
                      <p className="mt-1 text-xs text-gray-400">
                        {new Date(refund.processedAt).toLocaleString("en-PK")}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            <button
              onClick={() => window.print()}
              className="mt-5 w-full rounded-xl bg-[#153b35] py-3 font-semibold text-white transition hover:bg-emerald-700"
            >
              Print Receipt
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalesHistory;
