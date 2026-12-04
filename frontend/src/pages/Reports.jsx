
import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  TrendingUp,
  ShoppingCart,
  Banknote,
  Package,
  AlertTriangle,
  CalendarDays,
  Download,
  Printer,
  RefreshCw,
  Pill,
  CreditCard,
  Wallet,
} from "lucide-react";

const SALES_API = "https://rajputmedicalpos-backend.vercel.app/api/sales";
const MEDICINES_API = "https://rajputmedicalpos-backend.vercel.app/api/medicines";

const money = (value) =>
  `Rs. ${Number(value || 0).toLocaleString("en-PK")}`;

const Reports = () => {
  const [sales, setSales] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [period, setPeriod] = useState("month");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError("");

      const [salesRes, medicinesRes] = await Promise.all([
        fetch(SALES_API),
        fetch(MEDICINES_API),
      ]);

      if (!salesRes.ok || !medicinesRes.ok) {
        throw new Error("API data load nahi ho saka.");
      }

      const salesData = await salesRes.json();
      const medicinesData = await medicinesRes.json();

      setSales(salesData.sales || salesData.data || []);
      setMedicines(
        medicinesData.medicines || medicinesData.data || []
      );
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const filteredSales = useMemo(() => {
    const now = new Date();

    return sales.filter((sale) => {
      if (sale.status === "Cancelled") return false;

      const saleDate = new Date(sale.createdAt || sale.date);

      if (Number.isNaN(saleDate.getTime())) return false;

      if (startDate || endDate) {
        const date = saleDate.toISOString().slice(0, 10);

        if (startDate && date < startDate) return false;
        if (endDate && date > endDate) return false;

        return true;
      }

      if (period === "today") {
        return saleDate.toDateString() === now.toDateString();
      }

      if (period === "week") {
        const weekAgo = new Date();
        weekAgo.setDate(now.getDate() - 6);
        weekAgo.setHours(0, 0, 0, 0);
        return saleDate >= weekAgo;
      }

      if (period === "month") {
        return (
          saleDate.getMonth() === now.getMonth() &&
          saleDate.getFullYear() === now.getFullYear()
        );
      }

      if (period === "year") {
        return saleDate.getFullYear() === now.getFullYear();
      }

      return true;
    });
  }, [sales, period, startDate, endDate]);

  const stats = useMemo(() => {
    const revenue = filteredSales.reduce(
      (sum, sale) => sum + Number(sale.total || 0),
      0
    );

    const totalItems = filteredSales.reduce(
      (sum, sale) =>
        sum +
        (sale.items || []).reduce(
          (itemSum, item) =>
            itemSum + Number(item.quantity || 0),
          0
        ),
      0
    );

    const cash = filteredSales
      .filter((sale) => sale.payment === "Cash")
      .reduce((sum, sale) => sum + Number(sale.total || 0), 0);

    const card = filteredSales
      .filter((sale) => sale.payment === "Card")
      .reduce((sum, sale) => sum + Number(sale.total || 0), 0);

    return {
      revenue,
      totalSales: filteredSales.length,
      totalItems,
      average:
        filteredSales.length > 0
          ? revenue / filteredSales.length
          : 0,
      cash,
      card,
    };
  }, [filteredSales]);

  const topMedicines = useMemo(() => {
    const medicineMap = {};

    filteredSales.forEach((sale) => {
      (sale.items || []).forEach((item) => {
        const name = item.name || "Unknown Medicine";

        if (!medicineMap[name]) {
          medicineMap[name] = {
            name,
            quantity: 0,
            revenue: 0,
          };
        }

        medicineMap[name].quantity += Number(item.quantity || 0);
        medicineMap[name].revenue +=
          Number(item.quantity || 0) * Number(item.price || 0);
      });
    });

    return Object.values(medicineMap)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 7);
  }, [filteredSales]);

  const lowStockMedicines = medicines.filter(
    (medicine) =>
      Number(medicine.stock || 0) <=
      Number(medicine.minStock || 0)
  );

  const dailySales = useMemo(() => {
    const map = {};

    filteredSales.forEach((sale) => {
      const date = new Date(sale.createdAt || sale.date);
      if (Number.isNaN(date.getTime())) return;

      const key = date.toISOString().slice(0, 10);

      if (!map[key]) {
        map[key] = {
          date: key,
          revenue: 0,
          count: 0,
        };
      }

      map[key].revenue += Number(sale.total || 0);
      map[key].count += 1;
    });

    return Object.values(map).sort(
      (a, b) => a.date.localeCompare(b.date)
    );
  }, [filteredSales]);

  const maxRevenue = Math.max(
    ...dailySales.map((item) => item.revenue),
    1
  );

  const exportCSV = () => {
    const rows = [
      ["Invoice", "Customer", "Date", "Items", "Payment", "Total"],
      ...filteredSales.map((sale) => [
        sale.invoice || "",
        sale.customer || "Walk-in Customer",
        sale.createdAt || sale.date || "",
        (sale.items || []).reduce(
          (sum, item) => sum + Number(item.quantity || 0),
          0
        ),
        sale.payment || "",
        sale.total || 0,
      ]),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "pharmacy-sales-report.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const resetFilters = () => {
    setPeriod("month");
    setStartDate("");
    setEndDate("");
  };

  const StatCard = ({ title, value, subtitle, icon: Icon, color }) => (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <h3 className="mt-2 text-2xl font-bold text-gray-800">
            {value}
          </h3>
          <p className="mt-1 text-xs text-gray-400">{subtitle}</p>
        </div>

        <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${color}`}>
          <Icon size={23} />
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center font-[Arial]">
        <RefreshCw className="animate-spin text-[#176b55]" size={30} />
        <span className="ml-3 text-gray-500">Loading reports...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-[Arial]">

      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-[#e6f3ee] p-2.5 text-[#176b55]">
              <BarChart3 size={25} />
            </div>

            <h1 className="text-2xl font-bold text-gray-800">
              Reports & Analytics
            </h1>
          </div>

          <p className="mt-2 text-sm text-gray-500">
            Apni pharmacy ki sales aur inventory performance check karein.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={fetchReports}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={exportCSV}
            className="flex items-center gap-2 rounded-xl bg-[#176b55] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#125442]"
          >
            <Download size={17} />
            Export CSV
          </button>

          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 rounded-xl bg-gray-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-700"
          >
            <Printer size={17} />
            Print
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          <AlertTriangle size={18} />
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <CalendarDays size={19} className="text-[#176b55]" />
          <h2 className="font-bold text-gray-800">Report Filters</h2>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="flex-1">
            <label className="mb-2 block text-xs font-semibold text-gray-500">
              Select Period
            </label>

            <select
              value={period}
              onChange={(e) => {
                setPeriod(e.target.value);
                setStartDate("");
                setEndDate("");
              }}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#176b55]"
            >
              <option value="today">Today</option>
              <option value="week">Last 7 Days</option>
              <option value="month">This Month</option>
              <option value="year">This Year</option>
              <option value="all">All Time</option>
            </select>
          </div>

          <div className="flex-1">
            <label className="mb-2 block text-xs font-semibold text-gray-500">
              Start Date
            </label>

            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPeriod("custom");
              }}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#176b55]"
            />
          </div>

          <div className="flex-1">
            <label className="mb-2 block text-xs font-semibold text-gray-500">
              End Date
            </label>

            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPeriod("custom");
              }}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-[#176b55]"
            />
          </div>

          <button
            onClick={resetFilters}
            className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Revenue"
          value={money(stats.revenue)}
          subtitle="Completed sales revenue"
          icon={Banknote}
          color="bg-green-50 text-green-600"
        />

        <StatCard
          title="Total Sales"
          value={stats.totalSales.toLocaleString()}
          subtitle="Completed invoices"
          icon={ShoppingCart}
          color="bg-blue-50 text-blue-600"
        />

        <StatCard
          title="Items Sold"
          value={stats.totalItems.toLocaleString()}
          subtitle="Total medicine quantities"
          icon={Package}
          color="bg-purple-50 text-purple-600"
        />

        <StatCard
          title="Average Sale"
          value={money(stats.average)}
          subtitle="Revenue per invoice"
          icon={TrendingUp}
          color="bg-orange-50 text-orange-600"
        />
      </div>

      {/* Sales Chart */}
      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="mb-6">
          <h2 className="text-lg font-bold text-gray-800">
            Sales Performance
          </h2>

          <p className="mt-1 text-sm text-gray-400">
            Daily revenue based on selected period
          </p>
        </div>

        {dailySales.length === 0 ? (
          <div className="flex h-52 items-center justify-center text-sm text-gray-400">
            No sales data available for this period.
          </div>
        ) : (
          <div className="space-y-4">
            {dailySales.slice(-12).map((item) => (
              <div
                key={item.date}
                className="grid grid-cols-[85px_1fr_105px] items-center gap-3"
              >
                <span className="text-xs text-gray-500">
                  {new Date(item.date + "T00:00:00").toLocaleDateString("en-PK", {
                    day: "2-digit",
                    month: "short",
                  })}
                </span>

                <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-[#23866a] transition-all"
                    style={{
                      width: `${(item.revenue / maxRevenue) * 100}%`,
                    }}
                  />
                </div>

                <span className="text-right text-xs font-bold text-gray-700">
                  {money(item.revenue)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Payment + Top Medicines */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">

        {/* Payment Methods */}
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-gray-800">
            Payment Methods
          </h2>

          <p className="mt-1 text-sm text-gray-400">
            Cash aur Card se hasil hone wali amount
          </p>

          <div className="mt-6 space-y-5">
            <div>
              <div className="mb-2 flex justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                  <Wallet size={18} className="text-green-600" />
                  Cash
                </div>

                <span className="font-bold text-gray-800">
                  {money(stats.cash)}
                </span>
              </div>

              <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-green-500"
                  style={{
                    width: `${stats.revenue ? (stats.cash / stats.revenue) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                  <CreditCard size={18} className="text-blue-600" />
                  Card
                </div>

                <span className="font-bold text-gray-800">
                  {money(stats.card)}
                </span>
              </div>

              <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-blue-500"
                  style={{
                    width: `${stats.revenue ? (stats.card / stats.revenue) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Top Selling Medicines */}
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-2">
            <Pill size={20} className="text-[#176b55]" />

            <div>
              <h2 className="text-lg font-bold text-gray-800">
                Top Selling Medicines
              </h2>

              <p className="text-xs text-gray-400">
                Medicines sold in selected period
              </p>
            </div>
          </div>

          {topMedicines.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-400">
              No medicine sales found.
            </p>
          ) : (
            <div className="space-y-4">
              {topMedicines.map((item, index) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-3 border-b border-gray-50 pb-3 last:border-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eaf4f0] text-sm font-bold text-[#176b55]">
                      {index + 1}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-800">
                        {item.name}
                      </p>

                      <p className="text-xs text-gray-400">
                        {item.quantity} units sold
                      </p>
                    </div>
                  </div>

                  <span className="shrink-0 text-sm font-bold text-gray-700">
                    {money(item.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Low Stock */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-100 p-5">
          <div className="flex items-center gap-2">
            <AlertTriangle size={21} className="text-orange-500" />

            <div>
              <h2 className="font-bold text-gray-800">
                Low Stock Report
              </h2>

              <p className="text-xs text-gray-400">
                Medicines that need restocking
              </p>
            </div>
          </div>

          <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-600">
            {lowStockMedicines.length} Medicines
          </span>
        </div>

        {lowStockMedicines.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-400">
            All medicines have sufficient stock.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4">Medicine</th>
                  <th className="px-5 py-4">Category</th>
                  <th className="px-5 py-4">Available Stock</th>
                  <th className="px-5 py-4">Minimum Stock</th>
                  <th className="px-5 py-4">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {lowStockMedicines.map((medicine) => (
                  <tr key={medicine._id}>
                    <td className="px-5 py-4 font-semibold text-gray-800">
                      {medicine.name}
                    </td>

                    <td className="px-5 py-4 text-gray-500">
                      {medicine.category}
                    </td>

                    <td className="px-5 py-4 font-bold text-red-600">
                      {medicine.stock}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {medicine.minStock}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-600">
                        Low Stock
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Sales */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b border-gray-100 p-5">
          <h2 className="font-bold text-gray-800">
            Sales Transactions
          </h2>

          <p className="mt-1 text-xs text-gray-400">
            Completed invoices for selected period
          </p>
        </div>

        {filteredSales.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-400">
            No transactions found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4">Invoice</th>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Payment</th>
                  <th className="px-5 py-4">Total</th>
                  <th className="px-5 py-4">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredSales.map((sale) => (
                  <tr key={sale._id}>
                    <td className="px-5 py-4 font-bold text-[#176b55]">
                      {sale.invoice}
                    </td>

                    <td className="px-5 py-4 text-gray-700">
                      {sale.customer || "Walk-in Customer"}
                    </td>

                    <td className="px-5 py-4 text-gray-500">
                      {new Date(sale.createdAt || sale.date).toLocaleDateString("en-PK")}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {sale.payment}
                    </td>

                    <td className="px-5 py-4 font-bold text-gray-800">
                      {money(sale.total)}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-600">
                        {sale.status || "Completed"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-center text-xs text-gray-400">
        Pharmacy POS • Reports generated from your saved sales and medicine records.
      </p>

      <style>{`
        @media print {
          body {
            background: white !important;
          }

          button, select, input {
            display: none !important;
          }

          main {
            margin: 0 !important;
            padding: 0 !important;
          }
        }
      `}</style>
    </div>
  );
};

export default Reports;
