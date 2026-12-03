
import React, { useEffect, useState } from "react";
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
} from "lucide-react";

const API_URL = "http://localhost:8080/api/sales";

const formatPrice = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-PK")}`;

const SalesHistory = () => {
  const [sales, setSales] = useState([]);
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("All");
  const [selectedSale, setSelectedSale] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  // Fetch Sales from Backend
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
    } catch (err) {
      setError(err.message || "Unable to load sales.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSales();
  }, []);

  // Statistics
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

  // Search and Filter
  const filteredSales = sales.filter((sale) => {
    const matchesSearch = `${sale.invoice || ""} ${
      sale.customer || ""
    }`
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesPayment =
      paymentFilter === "All" ||
      sale.payment === paymentFilter;

    return matchesSearch && matchesPayment;
  });

  // Delete Sale
  const deleteSale = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this sale?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      setError("");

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
    } catch (err) {
      setError(err.message || "Unable to delete sale.");
    } finally {
      setDeletingId(null);
    }
  };

  // Format Date
  const formatDate = (sale) => {
    if (sale.date) return sale.date;

    if (sale.createdAt) {
      return new Date(sale.createdAt).toLocaleDateString("en-PK");
    }

    return "N/A";
  };

  return (
    <div className="min-h-screen bg-[#f5f7f8] p-4 font-[Arial] sm:p-6 lg:p-8">

      {/* Header */}
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#153b35]">
            Sales History
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Track and manage all pharmacy sales transactions.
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

      {/* Error Message */}
      {error && (
        <div className="mb-5 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          <span>{error}</span>

          <button onClick={() => setError("")}>
            <X size={18} />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

        {/* Total Sales */}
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

        {/* Total Revenue */}
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Revenue</p>

              <h2 className="mt-2 text-2xl font-bold text-gray-800">
                {formatPrice(totalRevenue)}
              </h2>
            </div>

            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
              <Banknote size={23} />
            </div>
          </div>
        </div>

        {/* Items Sold */}
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:col-span-2 xl:col-span-1">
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
      </div>

      {/* Sales Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">

        {/* Table Header */}
        <div className="flex flex-col gap-4 border-b border-gray-100 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-bold text-gray-800">
              All Transactions
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Complete record of your sales.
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

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-gray-50">
              <tr className="text-xs uppercase tracking-wider text-gray-500">
                <th className="px-5 py-4">Invoice</th>
                <th className="px-5 py-4">Customer</th>
                <th className="px-5 py-4">Items</th>
                <th className="px-5 py-4">Total Amount</th>
                <th className="px-5 py-4">Payment</th>
                <th className="px-5 py-4">Date</th>
                <th className="px-5 py-4">Status</th>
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
                          sale.status === "Completed"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-600"
                        }`}
                      >
                        {sale.status || "Completed"}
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

      {/* Receipt Modal */}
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

              {(selectedSale.items || []).map((item, index) => (
                <div
                  key={index}
                  className="mb-3 flex justify-between gap-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-gray-700">
                      {item.name}
                    </p>

                    <p className="text-xs text-gray-500">
                      {item.quantity} × {formatPrice(item.price)}
                    </p>
                  </div>

                  <span className="font-semibold text-gray-800">
                    {formatPrice(
                      Number(
                        item.subtotal ??
                          Number(item.quantity) * Number(item.price)
                      )
                    )}
                  </span>
                </div>
              ))}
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

                <span>
                  - {formatPrice(selectedSale.discount)}
                </span>
              </div>
            )}

            <div className="flex justify-between text-lg font-bold text-[#153b35]">
              <span>Total Amount</span>

              <span>{formatPrice(selectedSale.total)}</span>
            </div>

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
