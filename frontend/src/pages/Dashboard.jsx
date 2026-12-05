import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ShoppingCart,
  Package,
  Pill,
  TrendingUp,
  RefreshCw,
  Plus,
  ArrowRight,
  MoreHorizontal,
  Banknote,
  X,
  CalendarDays,
  Receipt,
  Boxes,
  AlertTriangle,
  Wallet,
  Clock,
  UserRound,
  HeartPulse,
  Activity,
  Stethoscope,
  ShieldCheck,
} from "lucide-react";

const MEDICINES_API = "https://rajputmedicalpos-backend.vercel.app/api/medicines";
const SALES_API = "https://rajputmedicalpos-backend.vercel.app/api/sales";
const PURCHASES_API = "https://rajputmedicalpos-backend.vercel.app/api/purchases";

const formatPrice = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-PK")}`;

const getArray = (result) => {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.data)) return result.data;
  if (Array.isArray(result?.sales)) return result.sales;
  if (Array.isArray(result?.purchases)) return result.purchases;
  if (Array.isArray(result?.medicines)) return result.medicines;
  return [];
};

const getRecordDate = (record) => {
  const value = record?.date || record?.createdAt || record?.updatedAt;
  if (!value) return null;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const getMonthRecords = (records, year, month) =>
  records.filter((record) => {
    const date = getRecordDate(record);
    return (
      date &&
      date.getFullYear() === year &&
      date.getMonth() === month
    );
  });

const getRefundedAmount = (sale) =>
  Math.max(0, Number(sale?.refundedAmount || 0));

const getOriginalSaleTotal = (sale) =>
  Math.max(0, Number(sale?.total || 0));

const getSaleTotal = (sale) =>
  Math.max(0, getOriginalSaleTotal(sale) - getRefundedAmount(sale));

// Extra amount collected with a sale
const getDoctorPracticeFee = (sale) =>
  Math.max(0, Number(sale?.doctorPracticeFee || 0));

// Charity support: medicine bill mein di gayi subsidy.
// Is amount ko extra sales income nahi samjha jayega.
const getCharitySupport = (sale) => {
  if (!sale) return 0;

  const possibleFields = [
    sale.charityAppliedAmount,
    sale.charityDonation,
    sale.charitySupport,
    sale.charityAmount,
    sale.donationAmount,
    sale.charityDiscount,
    sale.charitySubsidy,
    sale.charityGiven,
    sale.charityContribution,
    sale.charityPaid,
  ];

  for (const value of possibleFields) {
    if (value !== undefined && value !== null && value !== "") {
      const amount = Number(value);

      if (Number.isFinite(amount) && amount > 0) {
        return amount;
      }
    }
  }

  const nestedCharity =
    sale.charity ||
    sale.donation ||
    sale.charityDetails ||
    sale.donationDetails;

  if (nestedCharity && typeof nestedCharity === "object") {
    const nestedAmount =
      nestedCharity.amount ??
      nestedCharity.value ??
      nestedCharity.appliedAmount ??
      nestedCharity.charityAppliedAmount ??
      nestedCharity.donationAmount;

    const amount = Number(nestedAmount);

    if (Number.isFinite(amount) && amount > 0) {
      return amount;
    }
  }

  return 0;
};

const getPaidAmount = (sale) => {
  const netTotal = getSaleTotal(sale);

  if (sale.paidAmount != null) {
    return Math.min(
      netTotal,
      Math.max(0, Number(sale.paidAmount) || 0)
    );
  }

  const method = String(
    sale.paymentMethod || sale.paymentStatus || ""
  ).toLowerCase();

  if (
    method.includes("credit") ||
    method.includes("udhar") ||
    method.includes("unpaid")
  ) {
    return 0;
  }

  if (
    method.includes("partial") ||
    method.includes("partially")
  ) {
    return 0;
  }

  return netTotal;
};

const getDueAmount = (sale) =>
  Math.max(0, getSaleTotal(sale) - getPaidAmount(sale));

const getSaleProfit = (sale) => {
  let originalProfit = 0;

  if (sale.grossProfit != null) {
    originalProfit = Number(sale.grossProfit) || 0;
  } else if (sale.profit != null) {
    originalProfit = Number(sale.profit) || 0;
  } else {
    originalProfit = (sale.items || []).reduce((total, item) => {
      const quantity = Number(item.quantity || 0);
      const sellingPrice = Number(item.price || item.sellingPrice || 0);

      const purchasePrice = Number(
        item.purchasePrice ||
        item.costPrice ||
        item.medicine?.purchasePrice ||
        0
      );

      return total + (sellingPrice - purchasePrice) * quantity;
    }, 0);
  }

  const refundedProfit = Number(sale.refundedProfit || 0);

  return originalProfit - refundedProfit;
};

const getPurchaseTotal = (purchase) =>
  Number(purchase.total || 0);

const getMedicineStockValue = (medicine) => {
  const stock = Number(medicine.stock || 0);
  const purchasePrice = Number(
    medicine.purchasePrice ||
    medicine.costPrice ||
    medicine.buyPrice ||
    0
  );

  return stock * purchasePrice;
};

const getMonthName = (date) =>
  date.toLocaleString("en-PK", { month: "long" });

// ==========================================
// MEDICAL INTRO ANIMATION
// ==========================================

function MedicalIntro() {
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center overflow-hidden bg-[#102e2a]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(35,116,94,0.35),_transparent_65%)]" />

      <div className="absolute left-1/2 top-1/2 h-[280px] w-[280px] -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full border border-emerald-300/20 [animation-duration:2s]" />

      <div className="absolute left-1/2 top-1/2 h-[220px] w-[220px] -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-full border border-emerald-300/30" />

      <div className="relative z-10 flex flex-col items-center px-5 text-center">
        <div className="relative flex h-28 w-28 items-center justify-center rounded-[30px] border border-emerald-300/30 bg-white/10 shadow-[0_0_70px_rgba(16,185,129,0.2)] backdrop-blur-xl">
          <div className="absolute inset-2 rounded-[23px] border border-white/10" />

          <Pill
            size={48}
            strokeWidth={1.5}
            className="animate-pulse text-emerald-300"
          />

          <div className="absolute -right-2 -top-2 flex h-9 w-9 items-center justify-center rounded-full border-4 border-[#102e2a] bg-emerald-400 text-[#102e2a]">
            <ShieldCheck size={18} />
          </div>
        </div>

        <h1 className="mt-8 text-2xl font-bold tracking-[0.2em] text-white sm:text-3xl">
          MEDIPOS
        </h1>

        <p className="mt-2 text-xs font-semibold tracking-[0.3em] text-emerald-300">
          PHARMACY MANAGEMENT SYSTEM
        </p>

        <div className="mt-8 flex items-center gap-2">
          <Activity size={17} className="animate-pulse text-emerald-400" />
          <span className="text-xs font-medium tracking-widest text-emerald-100">
            INITIALIZING PHARMACY SYSTEM
          </span>
        </div>

        <div className="mt-5 h-1.5 w-52 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-full origin-left animate-[loading_2s_ease-in-out_forwards] rounded-full bg-emerald-400" />
        </div>

        <p className="mt-4 text-[10px] tracking-widest text-emerald-200/50">
          SECURE • RELIABLE • PROFESSIONAL
        </p>
      </div>

      <style>{`
        @keyframes loading {
          0% { transform: scaleX(0); }
          100% { transform: scaleX(1); }
        }
      `}</style>
    </div>
  );
}

// ==========================================
// DASHBOARD
// ==========================================

function Dashboard() {
  const navigate = useNavigate();

  const [medicines, setMedicines] = useState([]);
  const [sales, setSales] = useState([]);
  const [purchases, setPurchases] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeModal, setActiveModal] = useState("");
  const [saleTab, setSaleTab] = useState("all");
  const [showMedicalIntro, setShowMedicalIntro] = useState(true);

  // Staff ko dashboard access nahi milega
  useEffect(() => {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "null");
      const token = localStorage.getItem("token");

      if (!token || !user) {
        navigate("/login", { replace: true });
        return;
      }

      if (user.role !== "admin") {
        navigate("/sales", { replace: true });
      }
    } catch {
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  // Medical animation
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowMedicalIntro(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  const now = new Date();

  const currentMonth = new Date(
    now.getFullYear(),
    now.getMonth(),
    1
  );

  const previousMonth = new Date(
    now.getFullYear(),
    now.getMonth() - 1,
    1
  );

  const currentMonthSales = useMemo(
    () =>
      getMonthRecords(
        sales,
        currentMonth.getFullYear(),
        currentMonth.getMonth()
      ),
    [sales]
  );

  const previousMonthSales = useMemo(
    () =>
      getMonthRecords(
        sales,
        previousMonth.getFullYear(),
        previousMonth.getMonth()
      ),
    [sales]
  );

  const currentMonthPurchases = useMemo(
    () =>
      getMonthRecords(
        purchases,
        currentMonth.getFullYear(),
        currentMonth.getMonth()
      ),
    [purchases]
  );

  const previousMonthPurchases = useMemo(
    () =>
      getMonthRecords(
        purchases,
        previousMonth.getFullYear(),
        previousMonth.getMonth()
      ),
    [purchases]
  );

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError("");

      const [medicineResponse, salesResponse, purchasesResponse] =
        await Promise.all([
          fetch(MEDICINES_API),
          fetch(SALES_API),
          fetch(PURCHASES_API),
        ]);

      const [medicineResult, salesResult, purchasesResult] =
        await Promise.all([
          medicineResponse.json(),
          salesResponse.json(),
          purchasesResponse.json(),
        ]);

      if (!medicineResponse.ok) {
        throw new Error(
          medicineResult.message || "Medicines load nahi ho sake."
        );
      }

      if (!salesResponse.ok) {
        throw new Error(
          salesResult.message || "Sales load nahi ho sakin."
        );
      }

      if (!purchasesResponse.ok) {
        throw new Error(
          purchasesResult.message || "Purchases load nahi ho sakin."
        );
      }

      setMedicines(getArray(medicineResult));
      setSales(getArray(salesResult));
      setPurchases(getArray(purchasesResult));
    } catch (err) {
      setError(err.message || "Dashboard data load nahi hua.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        const [medicineResponse, salesResponse, purchasesResponse] =
          await Promise.all([
            fetch(MEDICINES_API),
            fetch(SALES_API),
            fetch(PURCHASES_API),
          ]);

        const [medicineResult, salesResult, purchasesResult] =
          await Promise.all([
            medicineResponse.json(),
            salesResponse.json(),
            purchasesResponse.json(),
          ]);

        if (!medicineResponse.ok) {
          throw new Error(
            medicineResult.message || "Medicines load nahi ho sake."
          );
        }

        if (!salesResponse.ok) {
          throw new Error(
            salesResult.message || "Sales load nahi ho sakin."
          );
        }

        if (!purchasesResponse.ok) {
          throw new Error(
            purchasesResult.message || "Purchases load nahi ho sakin."
          );
        }

        if (isMounted) {
          setMedicines(getArray(medicineResult));
          setSales(getArray(salesResult));
          setPurchases(getArray(purchasesResult));
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Dashboard data load nahi hua.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadData();

    const handleFocus = () => loadData();

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        loadData();
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      isMounted = false;
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  // ALL-TIME NET SALES
  const totalRevenue = sales.reduce(
    (total, sale) => total + getSaleTotal(sale),
    0
  );

  const totalRefundAmount = sales.reduce(
    (total, sale) => total + getRefundedAmount(sale),
    0
  );

  // CURRENT MONTH CASH / CREDIT
  const currentCashSales = currentMonthSales.filter(
    (sale) => getDueAmount(sale) === 0
  );

  const currentCreditSales = currentMonthSales.filter(
    (sale) => getDueAmount(sale) > 0
  );

  const currentCashAmount = currentMonthSales.reduce(
    (total, sale) => total + getPaidAmount(sale),
    0
  );

  const currentCreditAmount = currentMonthSales.reduce(
    (total, sale) => total + getDueAmount(sale),
    0
  );

  const currentSalesAmount = currentMonthSales.reduce(
    (total, sale) => total + getSaleTotal(sale),
    0
  );

  // PREVIOUS MONTH CASH / CREDIT
  const previousCashAmount = previousMonthSales.reduce(
    (total, sale) => total + getPaidAmount(sale),
    0
  );

  const previousCreditAmount = previousMonthSales.reduce(
    (total, sale) => total + getDueAmount(sale),
    0
  );

  const previousSalesAmount = previousMonthSales.reduce(
    (total, sale) => total + getSaleTotal(sale),
    0
  );

  // ALL-TIME RECEIVED AND OUTSTANDING
  const totalReceived = sales.reduce(
    (total, sale) => total + getPaidAmount(sale),
    0
  );

  const totalOutstanding = sales.reduce(
    (total, sale) => total + getDueAmount(sale),
    0
  );

  // Doctor practice fee and charity support summary
  const totalDoctorPracticeFee = sales.reduce(
    (total, sale) => total + getDoctorPracticeFee(sale),
    0
  );

  const currentMonthDoctorPracticeFee = currentMonthSales.reduce(
    (total, sale) => total + getDoctorPracticeFee(sale),
    0
  );

  const totalCharitySupport = sales.reduce(
    (total, sale) => total + getCharitySupport(sale),
    0
  );

  const currentMonthCharitySupport = currentMonthSales.reduce(
    (total, sale) => total + getCharitySupport(sale),
    0
  );

  // PURCHASES
  const totalPurchaseAmount = purchases
    .filter((purchase) => purchase.status !== "Cancelled")
    .reduce(
      (total, purchase) => total + getPurchaseTotal(purchase),
      0
    );

  const currentPurchaseAmount = currentMonthPurchases
    .filter((purchase) => purchase.status !== "Cancelled")
    .reduce(
      (total, purchase) => total + getPurchaseTotal(purchase),
      0
    );

  const previousPurchaseAmount = previousMonthPurchases
    .filter((purchase) => purchase.status !== "Cancelled")
    .reduce(
      (total, purchase) => total + getPurchaseTotal(purchase),
      0
    );

  // STOCK
  const totalStock = medicines.reduce(
    (total, medicine) => total + Number(medicine.stock || 0),
    0
  );

  const totalStockValue = medicines.reduce(
    (total, medicine) => total + getMedicineStockValue(medicine),
    0
  );

  const lowStockMedicines = medicines.filter((medicine) => {
    const minimumStock = Number(medicine.minStock ?? 10);
    return Number(medicine.stock || 0) <= minimumStock;
  });

  // PROFIT AFTER REFUNDS
  const totalGrossProfit = sales.reduce(
    (total, sale) => total + getSaleProfit(sale),
    0
  );

  const currentMonthProfit = currentMonthSales.reduce(
    (total, sale) => total + getSaleProfit(sale),
    0
  );

  const previousMonthProfit = previousMonthSales.reduce(
    (total, sale) => total + getSaleProfit(sale),
    0
  );

  const totalCustomers = new Set(
    sales
      .map((sale) =>
        String(
          typeof sale.customer === "object"
            ? sale.customer?.name || ""
            : sale.customer || ""
        ).trim().toLowerCase()
      )
      .filter(
        (customer) =>
          customer && customer !== "walk-in customer"
      )
  ).size;

  const getComparison = (current, previous) => {
    if (previous === 0) {
      return current > 0 ? "New activity" : "No activity";
    }

    const percentage =
      ((current - previous) / Math.abs(previous)) * 100;

    return `${percentage > 0 ? "+" : ""}${percentage.toFixed(1)}%`;
  };

  const getComparisonColor = (current, previous) => {
    if (current > previous) return "text-emerald-600";
    if (current < previous) return "text-red-500";
    return "text-gray-500";
  };

  const recentMedicines = [...medicines]
    .sort(
      (a, b) =>
        new Date(b.createdAt || 0) -
        new Date(a.createdAt || 0)
    )
    .slice(0, 5);

  const stats = [
    {
      id: "sales",
      title: "Total Sale",
      value: formatPrice(currentSalesAmount),
      subtitle: `${currentMonthSales.length} transactions`,
      comparison: getComparison(currentSalesAmount, previousSalesAmount),
      comparisonText: `${getMonthName(previousMonth)} comparison`,
      icon: ShoppingCart,
      iconColor: "bg-emerald-50 text-emerald-700",
      current: currentSalesAmount,
      previous: previousSalesAmount,
    },
    {
      id: "purchases",
      title: "Total Purchase",
      value: formatPrice(currentPurchaseAmount),
      subtitle: `${currentMonthPurchases.length} purchase entries`,
      comparison: getComparison(currentPurchaseAmount, previousPurchaseAmount),
      comparisonText: `${getMonthName(previousMonth)} comparison`,
      icon: Package,
      iconColor: "bg-blue-50 text-blue-700",
      current: currentPurchaseAmount,
      previous: previousPurchaseAmount,
    },
    {
      id: "stock",
      title: "Remaining Stock",
      value: `${totalStock.toLocaleString("en-PK")} Tablets`,
      subtitle: `Stock value: ${formatPrice(totalStockValue)}`,
      comparison: `${medicines.length} medicines`,
      comparisonText: "Current inventory",
      icon: Boxes,
      iconColor: "bg-orange-50 text-orange-700",
    },
    {
      id: "profit",
      title: "Total Gross Profit",
      value: formatPrice(currentMonthProfit),
      subtitle: "Business profit this month",
      comparison: getComparison(currentMonthProfit, previousMonthProfit),
      comparisonText: `${getMonthName(previousMonth)} comparison`,
      icon: TrendingUp,
      iconColor: "bg-violet-50 text-violet-700",
      current: currentMonthProfit,
      previous: previousMonthProfit,
    },
  ];

  const actions = [
    {
      name: "New Sale",
      description: "Create a new customer bill",
      icon: ShoppingCart,
      color: "bg-emerald-50 text-emerald-700",
      path: "/sales",
    },
    {
      name: "Add Medicine",
      description: "Register a new medicine",
      icon: Pill,
      color: "bg-blue-50 text-blue-700",
      path: "/medicines",
    },
    {
      name: "Stock Entry",
      description: "Add medicine stock",
      icon: Package,
      color: "bg-orange-50 text-orange-700",
      path: "/purchases",
    },
    {
      name: "View Reports",
      description: "Check business reports",
      icon: TrendingUp,
      color: "bg-violet-50 text-violet-700",
      path: "/reports",
    },
  ];

  const modalTitle = {
    sales: "Sales & Udhar Details",
    purchases: "Purchase Details",
    stock: "Remaining Stock Details",
    profit: "Gross Profit Details",
  };

  const closeModal = () => setActiveModal("");

  const getSaleCustomer = (sale) => {
    if (typeof sale.customer === "string") return sale.customer;

    return (
      sale.customer?.name ||
      sale.customerName ||
      "Walk-in Customer"
    );
  };

  const renderTransactionRows = (records, type) => {
    if (!records.length) {
      return (
        <div className="py-12 text-center">
          <Receipt size={35} className="mx-auto text-gray-300" />
          <p className="mt-3 text-sm font-semibold text-gray-600">
            No records found
          </p>
          <p className="mt-1 text-xs text-gray-400">
            Is month mein abhi koi entry nahi hai.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {records.map((record, index) => {
          const amount =
            type === "sales"
              ? getSaleTotal(record)
              : Number(record.total || 0);

          const originalAmount = getOriginalSaleTotal(record);
          const refundedAmount = getRefundedAmount(record);
          const date = getRecordDate(record);
          const profit = getSaleProfit(record);
          const paid = getPaidAmount(record);
          const due = getDueAmount(record);

          return (
            <div
              key={record._id || index}
              className="rounded-xl border border-gray-100 bg-white p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-bold text-gray-800">
                    {record.invoice ||
                      `${type === "sales" ? "Sale" : "Purchase"} #${index + 1}`}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    {date
                      ? date.toLocaleString("en-PK")
                      : "Date unavailable"}
                  </p>

                  <p className="mt-2 flex items-center gap-1 text-sm text-gray-600">
                    <UserRound size={14} />
                    {type === "sales"
                      ? getSaleCustomer(record)
                      : record.supplierName ||
                        record.supplier?.name ||
                        "Unknown Supplier"}
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-bold text-[#153b35]">
                    {formatPrice(amount)}
                  </p>

                  {type === "sales" ? (
                    <div className="mt-2 space-y-1 text-xs">
                      {refundedAmount > 0 && (
                        <>
                          <p className="text-gray-500">
                            Original: {formatPrice(originalAmount)}
                          </p>
                          <p className="font-semibold text-red-600">
                            Refunded: -{formatPrice(refundedAmount)}
                          </p>
                          <p className="font-bold text-emerald-700">
                            Net Sale: {formatPrice(amount)}
                          </p>
                        </>
                      )}

                      <p className="font-semibold text-emerald-600">
                        Received: {formatPrice(paid)}
                      </p>

                      {due > 0 && (
                        <p className="font-semibold text-red-600">
                          Udhar: {formatPrice(due)}
                        </p>
                      )}

                      <p className="text-gray-500">
                        Profit: {formatPrice(profit)}
                      </p>

                      {getDoctorPracticeFee(record) > 0 && (
                        <p className="font-medium text-blue-700">
                          Doctor Practice Fee: {formatPrice(getDoctorPracticeFee(record))}
                        </p>
                      )}

                      {getCharitySupport(record) > 0 && (
                        <p className="font-medium text-rose-700">
                          Charity Support Given: {formatPrice(getCharitySupport(record))}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="mt-1 text-xs text-gray-500">
                      {record.paymentStatus || record.status || "Recorded"}
                    </p>
                  )}
                </div>
              </div>

              {type === "sales" && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      due > 0
                        ? "bg-red-50 text-red-600"
                        : "bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    {due > 0 ? "Udhar / Partial" : "Paid"}
                  </span>

                  {refundedAmount > 0 && (
                    <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
                      {record.refundStatus || "Refunded"}
                    </span>
                  )}
                </div>
              )}

              {record.items?.length > 0 && (
                <div className="mt-3 border-t border-gray-100 pt-3">
                  <p className="mb-2 text-xs font-semibold text-gray-500">
                    ITEMS
                  </p>

                  <div className="space-y-1">
                    {record.items.map((item, itemIndex) => (
                      <div
                        key={item._id || itemIndex}
                        className="flex justify-between gap-3 text-xs text-gray-600"
                      >
                        <span>
                          {item.name || item.medicine?.name || "Medicine"}
                        </span>
                        <span className="font-semibold">
                          Qty: {item.quantity}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const visibleSaleRecords = currentMonthSales.filter((sale) => {
    if (saleTab === "cash") return getDueAmount(sale) === 0;
    if (saleTab === "credit") return getDueAmount(sale) > 0;
    return true;
  });  return (
    <>
      {showMedicalIntro && <MedicalIntro />}

      <div className="w-full min-w-0 bg-[#f5f7f8] font-[Arial]">
        <main className="w-full p-4 sm:p-5 lg:p-8">

          {/* HEADER */}
          <section className="mb-8 flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-gradient-to-r from-[#153b35] to-[#23745e] p-6 text-white lg:p-8">
            <div>
              <p className="text-xs font-semibold tracking-widest text-emerald-200">
                PHARMACY MANAGEMENT
              </p>
              <h1 className="mt-3 text-2xl font-bold lg:text-3xl">
                Welcome to RAJPUT MEDICAL STORE
              </h1>
              <p className="mt-2 text-sm text-emerald-100/80">
                Manage your pharmacy business from one place.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={fetchDashboardData}
                disabled={loading}
                className="flex items-center gap-2 rounded-xl border border-white/30 px-4 py-3 text-sm font-semibold transition hover:bg-white/10 disabled:opacity-50"
              >
                <RefreshCw
                  size={17}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh
              </button>

              <button
                onClick={() => navigate("/sales")}
                className="flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#153b35] transition hover:bg-emerald-50"
              >
                <Plus size={18} />
                New Sale
              </button>
            </div>
          </section>

          {error && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              <span>{error}</span>
              <button
                onClick={fetchDashboardData}
                className="font-semibold underline"
              >
                Try Again
              </button>
            </div>
          )}

          {/* BUSINESS OVERVIEW */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-gray-800">
                Business Overview
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                Monthly performance and current inventory
              </p>
            </div>

            <span className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-gray-600 shadow-sm">
              <CalendarDays size={14} className="mr-2 inline" />
              {getMonthName(currentMonth)} {currentMonth.getFullYear()}
            </span>
          </div>

          {/* SUMMARY CARDS */}
          <section className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveModal(item.id);
                    if (item.id === "sales") setSaleTab("all");
                  }}
                  className="group min-w-0 rounded-2xl border border-gray-100 bg-white p-5 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg sm:p-6"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-500">
                        {item.title}
                      </p>
                      <h3 className="mt-3 break-words text-2xl font-bold tracking-tight text-gray-900">
                        {loading ? "Loading..." : item.value}
                      </h3>
                    </div>

                    <div className={`shrink-0 rounded-xl p-3 ${item.iconColor}`}>
                      <Icon size={23} />
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-gray-500">
                    {item.subtitle}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
                    <span
                      className={`text-xs font-bold ${
                        item.id === "stock"
                          ? "text-gray-600"
                          : getComparisonColor(
                              item.current || 0,
                              item.previous || 0
                            )
                      }`}
                    >
                      {item.comparison}
                    </span>
                    <span className="text-[11px] text-gray-400">
                      {item.comparisonText}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between text-xs font-semibold text-emerald-700">
                    <span>View full details</span>
                    <ArrowRight
                      size={16}
                      className="transition group-hover:translate-x-1"
                    />
                  </div>
                </button>
              );
            })}
          </section>

          {/* CASH / CREDIT QUICK SUMMARY */}
          <section className="mb-8 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-gray-800">
                  Cash & Udhar Summary
                </h3>
                <p className="mt-1 text-xs text-gray-500">
                  This month's payment collection after refunds
                </p>
              </div>

              <button
                onClick={() => {
                  setActiveModal("sales");
                  setSaleTab("all");
                }}
                className="text-sm font-semibold text-emerald-700 hover:text-emerald-900"
              >
                View Transactions →
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-emerald-50 p-4">
                <div className="flex items-center gap-2 text-emerald-700">
                  <Wallet size={18} />
                  <p className="text-xs font-semibold">Cash Received</p>
                </div>
                <p className="mt-3 break-words text-xl font-bold text-emerald-900">
                  {formatPrice(currentCashAmount)}
                </p>
                <p className="mt-1 text-xs text-emerald-700">
                  {currentCashSales.length} fully paid transactions
                </p>
              </div>

              <div className="rounded-xl bg-red-50 p-4">
                <div className="flex items-center gap-2 text-red-700">
                  <Clock size={18} />
                  <p className="text-xs font-semibold">Udhar Outstanding</p>
                </div>
                <p className="mt-3 break-words text-xl font-bold text-red-900">
                  {formatPrice(currentCreditAmount)}
                </p>
                <p className="mt-1 text-xs text-red-700">
                  {currentCreditSales.length} unpaid / partial transactions
                </p>
              </div>

              <div className="rounded-xl bg-blue-50 p-4">
                <div className="flex items-center gap-2 text-blue-700">
                  <Receipt size={18} />
                  <p className="text-xs font-semibold">Net Sale</p>
                </div>
                <p className="mt-3 break-words text-xl font-bold text-blue-900">
                  {formatPrice(currentSalesAmount)}
                </p>
                <p className="mt-1 text-xs text-blue-700">
                  Sale after refunds
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-gray-100 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-gray-700">
                    All-Time Outstanding Udhar
                  </p>
                  <p className="text-lg font-bold text-red-600">
                    {formatPrice(totalOutstanding)}
                  </p>
                </div>
                <p className="mt-1 text-xs text-gray-400">
                  Total amount still receivable from customers
                </p>
              </div>

              <div className="rounded-xl border border-orange-100 bg-orange-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-orange-800">
                    All-Time Refunded
                  </p>
                  <p className="text-lg font-bold text-orange-700">
                    {formatPrice(totalRefundAmount)}
                  </p>
                </div>
                <p className="mt-1 text-xs text-orange-600">
                  Money returned to customers
                </p>
              </div>
            </div>
          </section>

          {/* SALES OVERVIEW */}
          <section className="mb-8 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Banknote size={22} />
              </div>
              <div>
                <h3 className="font-bold text-gray-800">Sales Overview</h3>
                <p className="mt-1 text-xs text-gray-500">
                  All-time recorded business sales after refunds
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-xl bg-emerald-50 p-4">
                <p className="text-xs text-emerald-700">Net Revenue</p>
                <p className="mt-2 break-words text-xl font-bold text-[#153b35]">
                  {loading ? "..." : formatPrice(totalRevenue)}
                </p>
              </div>

              <div className="rounded-xl bg-blue-50 p-4">
                <p className="text-xs text-blue-700">Total Received</p>
                <p className="mt-2 break-words text-xl font-bold text-blue-900">
                  {loading ? "..." : formatPrice(totalReceived)}
                </p>
              </div>

              <div className="rounded-xl bg-red-50 p-4">
                <p className="text-xs text-red-700">Total Outstanding</p>
                <p className="mt-2 break-words text-xl font-bold text-red-900">
                  {loading ? "..." : formatPrice(totalOutstanding)}
                </p>
              </div>

              <div className="rounded-xl bg-orange-50 p-4">
                <p className="text-xs text-orange-700">Total Refunded</p>
                <p className="mt-2 break-words text-xl font-bold text-orange-900">
                  {loading ? "..." : formatPrice(totalRefundAmount)}
                </p>
              </div>
            </div>
          </section>

          {/* DOCTOR FEE & CHARITY SUPPORT */}
          <section className="mb-8 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5">
              <h3 className="text-lg font-bold text-gray-800">
                Doctor Fee & Charity Support
              </h3>
              <p className="mt-1 text-xs text-gray-500">
                Doctor practice fee and charity support recorded with sales.
                Charity support reduces the customer payable amount and is not
                counted as extra income.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                <div className="flex items-center gap-2 text-blue-700">
                  <Stethoscope size={18} />
                  <p className="text-xs font-semibold">Doctor Practice Fee</p>
                </div>
                <p className="mt-3 break-words text-xl font-bold text-blue-900">
                  {loading ? "..." : formatPrice(currentMonthDoctorPracticeFee)}
                </p>
                <p className="mt-1 text-xs text-blue-700">
                  This month
                </p>
                <div className="mt-3 border-t border-blue-200 pt-3">
                  <p className="text-xs text-blue-700">All-time collected</p>
                  <p className="mt-1 font-bold text-blue-900">
                    {loading ? "..." : formatPrice(totalDoctorPracticeFee)}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-rose-100 bg-rose-50 p-4">
                <div className="flex items-center gap-2 text-rose-700">
                  <HeartPulse size={18} />
                  <p className="text-xs font-semibold">Charity Support Given</p>
                </div>
                <p className="mt-3 break-words text-xl font-bold text-rose-900">
                  {loading ? "..." : formatPrice(currentMonthCharitySupport)}
                </p>
                <p className="mt-1 text-xs text-rose-700">
                  This month support given
                </p>
                <div className="mt-3 border-t border-rose-200 pt-3">
                  <p className="text-xs text-rose-700">All-time support given</p>
                  <p className="mt-1 font-bold text-rose-900">
                    {loading ? "..." : formatPrice(totalCharitySupport)}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* QUICK ACTIONS */}
          <section className="mb-8 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-800">
                  Quick Actions
                </h3>
                <p className="mt-1 text-xs text-gray-500">
                  Frequently used operations
                </p>
              </div>
              <MoreHorizontal className="text-gray-400" />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4 sm:gap-4">
              {actions.map((action) => {
                const Icon = action.icon;

                return (
                  <button
                    key={action.name}
                    onClick={() => navigate(action.path)}
                    className="group rounded-xl border border-gray-100 p-4 text-left transition hover:border-emerald-300 hover:shadow-md sm:p-5"
                  >
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${action.color}`}>
                      <Icon size={22} />
                    </div>
                    <h4 className="mt-4 text-sm font-bold text-gray-800">
                      {action.name}
                    </h4>
                    <p className="mt-1 text-xs text-gray-400">
                      {action.description}
                    </p>
                    <ArrowRight
                      size={16}
                      className="mt-3 text-gray-300 transition group-hover:text-emerald-600"
                    />
                  </button>
                );
              })}
            </div>
          </section>

          {/* RECENT MEDICINES */}
          <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-gray-800">
                  Recent Medicines
                </h3>
                <p className="mt-1 text-xs text-gray-500">
                  Latest inventory from your database
                </p>
              </div>

              <button
                onClick={() => navigate("/medicines")}
                className="text-sm font-semibold text-emerald-700 hover:text-emerald-900"
              >
                View All →
              </button>
            </div>

            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[600px] text-left">
                <thead>
                  <tr className="bg-gray-50 text-xs uppercase text-gray-500">
                    <th className="rounded-l-lg px-4 py-4">Medicine</th>
                    <th className="px-4">Category</th>
                    <th className="px-4">Stock</th>
                    <th className="px-4">Stock Value</th>
                    <th className="rounded-r-lg px-4">Status</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="5" className="px-4 py-10 text-center text-gray-500">
                        Loading medicines...
                      </td>
                    </tr>
                  ) : recentMedicines.length ? (
                    recentMedicines.map((medicine) => {
                      const stock = Number(medicine.stock || 0);
                      const isLowStock =
                        stock <= Number(medicine.minStock ?? 10);

                      return (
                        <tr
                          key={medicine._id}
                          className="border-b border-gray-100 text-sm last:border-0 hover:bg-gray-50"
                        >
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                                <Pill size={18} />
                              </div>
                              <span className="font-semibold text-gray-800">
                                {medicine.name}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 text-gray-500">
                            {medicine.category || "N/A"}
                          </td>
                          <td className="px-4 font-medium text-gray-700">
                            {stock} Tablets
                          </td>
                          <td className="px-4 font-semibold text-gray-700">
                            {formatPrice(getMedicineStockValue(medicine))}
                          </td>
                          <td className="px-4">
                            <span
                              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                                isLowStock
                                  ? "bg-red-50 text-red-600"
                                  : "bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              {isLowStock ? "Low Stock" : "Available"}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="5" className="px-4 py-10 text-center text-gray-500">
                        No medicines found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 gap-3 lg:hidden">
              {recentMedicines.map((medicine) => {
                const stock = Number(medicine.stock || 0);
                const isLowStock =
                  stock <= Number(medicine.minStock ?? 10);

                return (
                  <div
                    key={medicine._id}
                    className="rounded-xl border border-gray-100 p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                          <Pill size={19} />
                        </div>
                        <div className="min-w-0">
                          <h4 className="truncate text-sm font-bold text-gray-800">
                            {medicine.name}
                          </h4>
                          <p className="mt-1 text-xs text-gray-500">
                            {medicine.category || "N/A"}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          isLowStock
                            ? "bg-red-50 text-red-600"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {isLowStock ? "Low Stock" : "Available"}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 border-t border-gray-100 pt-3">
                      <div>
                        <p className="text-xs text-gray-400">Stock</p>
                        <p className="mt-1 text-sm font-semibold text-gray-700">
                          {stock} Tablets
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">Stock Value</p>
                        <p className="mt-1 text-sm font-semibold text-gray-700">
                          {formatPrice(getMedicineStockValue(medicine))}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}

              {!loading && recentMedicines.length === 0 && (
                <p className="py-8 text-center text-sm text-gray-500">
                  No medicines found.
                </p>
              )}
            </div>
          </section>

          {/* LOW STOCK ALERT */}
          <section className="mt-8 rounded-2xl border border-orange-100 bg-orange-50 p-5">
            <div className="flex items-center gap-3">
              <AlertTriangle
                className="shrink-0 text-orange-600"
                size={22}
              />
              <div>
                <h3 className="font-bold text-orange-800">
                  Low Stock Alert
                </h3>
                <p className="mt-1 text-sm text-orange-700">
                  {loading
                    ? "Checking inventory..."
                    : lowStockMedicines.length
                      ? `${lowStockMedicines.length} medicines need stock replenishment.`
                      : "All medicines have sufficient stock."}
                </p>
              </div>
            </div>

            {!loading && lowStockMedicines.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {lowStockMedicines.slice(0, 5).map((medicine) => (
                  <span
                    key={medicine._id}
                    className="rounded-lg border border-orange-200 bg-white px-3 py-2 text-xs font-medium text-orange-800"
                  >
                    {medicine.name} ({medicine.stock})
                  </span>
                ))}
              </div>
            )}
          </section>

          <footer className="mt-8 text-center text-xs text-gray-400">
            © 2026 RAJPUT MEDICAL STORE. All rights reserved.
          </footer>
        </main>

        {/* DETAILS MODAL */}
        {activeModal && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 sm:p-5"
            onClick={closeModal}
          >
            <div
              className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-gray-100 p-5 sm:p-6">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                    Business Details
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-gray-900">
                    {modalTitle[activeModal]}
                  </h2>
                </div>

                <button
                  onClick={closeModal}
                  className="rounded-xl bg-gray-100 p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-600"
                >
                  <X size={21} />
                </button>
              </div>

              <div className="max-h-[calc(90vh-90px)] overflow-y-auto p-5 sm:p-6">

                {/* SALES / UDHAAR DETAILS */}
                {activeModal === "sales" && (
                  <>
                    <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-xl bg-emerald-50 p-4">
                        <p className="text-xs text-emerald-700">
                          Cash Received
                        </p>
                        <p className="mt-2 text-lg font-bold text-emerald-900">
                          {formatPrice(currentCashAmount)}
                        </p>
                      </div>

                      <div className="rounded-xl bg-red-50 p-4">
                        <p className="text-xs text-red-700">
                          Udhar Remaining
                        </p>
                        <p className="mt-2 text-lg font-bold text-red-900">
                          {formatPrice(currentCreditAmount)}
                        </p>
                      </div>

                      <div className="rounded-xl bg-blue-50 p-4">
                        <p className="text-xs text-blue-700">
                          Net Sale
                        </p>
                        <p className="mt-2 text-lg font-bold text-blue-900">
                          {formatPrice(currentSalesAmount)}
                        </p>
                      </div>
                    </div>

                    <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-blue-100 bg-blue-50 p-3">
                        <p className="text-xs text-blue-700">
                          Doctor Practice Fee — This Month
                        </p>
                        <p className="mt-1 font-bold text-blue-900">
                          {formatPrice(currentMonthDoctorPracticeFee)}
                        </p>
                      </div>

                      <div className="rounded-xl border border-rose-100 bg-rose-50 p-3">
                        <p className="text-xs text-rose-700">
                          Charity Support Given — This Month
                        </p>
                        <p className="mt-1 font-bold text-rose-900">
                          {formatPrice(currentMonthCharitySupport)}
                        </p>
                      </div>
                    </div>

                    <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-blue-100 p-3">
                        <p className="text-xs text-blue-700">
                          Doctor Practice Fee — All Time
                        </p>
                        <p className="mt-1 font-bold text-blue-900">
                          {formatPrice(totalDoctorPracticeFee)}
                        </p>
                      </div>

                      <div className="rounded-xl border border-rose-100 p-3">
                        <p className="text-xs text-rose-700">
                          Charity Support Given — All Time
                        </p>
                        <p className="mt-1 font-bold text-rose-900">
                          {formatPrice(totalCharitySupport)}
                        </p>
                      </div>
                    </div>

                    <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-xl border border-gray-100 p-3">
                        <p className="text-xs text-gray-500">
                          Last Month Sale
                        </p>
                        <p className="mt-1 font-bold text-gray-800">
                          {formatPrice(previousSalesAmount)}
                        </p>
                      </div>

                      <div className="rounded-xl border border-gray-100 p-3">
                        <p className="text-xs text-gray-500">
                          All-Time Udhar
                        </p>
                        <p className="mt-1 font-bold text-red-600">
                          {formatPrice(totalOutstanding)}
                        </p>
                      </div>

                      <div className="rounded-xl border border-orange-100 bg-orange-50 p-3">
                        <p className="text-xs text-orange-700">
                          Total Refunded
                        </p>
                        <p className="mt-1 font-bold text-orange-800">
                          {formatPrice(totalRefundAmount)}
                        </p>
                      </div>
                    </div>

                    <div className="mb-4 flex flex-wrap gap-2">
                      {[
                        { id: "all", label: "All Sales" },
                        { id: "cash", label: "Cash Sales" },
                        { id: "credit", label: "Udhar Sales" },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          onClick={() => setSaleTab(tab.id)}
                          className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                            saleTab === tab.id
                              ? "bg-[#153b35] text-white"
                              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <h3 className="mb-3 font-bold text-gray-800">
                      {saleTab === "cash"
                        ? "Cash Transactions"
                        : saleTab === "credit"
                          ? "Udhar Transactions"
                          : "All Transactions"} — This Month
                    </h3>

                    {renderTransactionRows(visibleSaleRecords, "sales")}
                  </>
                )}

                {/* PURCHASE DETAILS */}
                {activeModal === "purchases" && (
                  <>
                    <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-xl bg-blue-50 p-4">
                        <p className="text-xs text-blue-700">
                          This Month
                        </p>
                        <p className="mt-2 text-lg font-bold text-blue-900">
                          {formatPrice(currentPurchaseAmount)}
                        </p>
                      </div>

                      <div className="rounded-xl bg-violet-50 p-4">
                        <p className="text-xs text-violet-700">
                          Last Month
                        </p>
                        <p className="mt-2 text-lg font-bold text-violet-900">
                          {formatPrice(previousPurchaseAmount)}
                        </p>
                      </div>

                      <div className="rounded-xl bg-emerald-50 p-4">
                        <p className="text-xs text-emerald-700">
                          Purchase Entries
                        </p>
                        <p className="mt-2 text-lg font-bold text-emerald-900">
                          {currentMonthPurchases.length}
                        </p>
                      </div>
                    </div>

                    <h3 className="mb-3 font-bold text-gray-800">
                      This Month Purchases
                    </h3>
                    {renderTransactionRows(currentMonthPurchases, "purchases")}

                    <h3 className="mb-3 mt-6 font-bold text-gray-800">
                      Last Month Purchases
                    </h3>
                    {renderTransactionRows(previousMonthPurchases, "purchases")}
                  </>
                )}

                {/* STOCK DETAILS */}
                {activeModal === "stock" && (
                  <>
                    <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-xl bg-orange-50 p-4">
                        <p className="text-xs text-orange-700">
                          Remaining Tablets
                        </p>
                        <p className="mt-2 text-xl font-bold text-orange-900">
                          {totalStock.toLocaleString("en-PK")}
                        </p>
                      </div>

                      <div className="rounded-xl bg-emerald-50 p-4">
                        <p className="text-xs text-emerald-700">
                          Stock Value
                        </p>
                        <p className="mt-2 break-words text-lg font-bold text-emerald-900">
                          {formatPrice(totalStockValue)}
                        </p>
                      </div>

                      <div className="rounded-xl bg-blue-50 p-4">
                        <p className="text-xs text-blue-700">
                          Total Medicines
                        </p>
                        <p className="mt-2 text-xl font-bold text-blue-900">
                          {medicines.length}
                        </p>
                      </div>
                    </div>

                    <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                      <p className="text-sm font-semibold text-amber-800">
                        Historical stock comparison unavailable
                      </p>
                      <p className="mt-1 text-xs leading-5 text-amber-700">
                        Last month's stock snapshot database mein save nahi
                        hai. Is liye puranay stock ka accurate comparison
                        show nahi kiya ja sakta.
                      </p>
                    </div>

                    <h3 className="mb-3 font-bold text-gray-800">
                      Medicine-wise Stock
                    </h3>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[500px] text-left">
                        <thead className="bg-gray-50 text-xs text-gray-500">
                          <tr>
                            <th className="rounded-l-lg px-3 py-3">
                              Medicine
                            </th>
                            <th className="px-3 py-3">Stock</th>
                            <th className="px-3 py-3">Purchase Price</th>
                            <th className="rounded-r-lg px-3 py-3">
                              Stock Value
                            </th>
                          </tr>
                        </thead>

                        <tbody>
                          {medicines.map((medicine) => (
                            <tr
                              key={medicine._id}
                              className="border-b border-gray-100 text-sm"
                            >
                              <td className="px-3 py-3 font-semibold text-gray-800">
                                {medicine.name}
                              </td>
                              <td className="px-3 py-3 text-gray-600">
                                {Number(medicine.stock || 0)} Tablets
                              </td>
                              <td className="px-3 py-3 text-gray-600">
                                {formatPrice(
                                  medicine.purchasePrice ||
                                  medicine.costPrice ||
                                  medicine.buyPrice ||
                                  0
                                )}
                              </td>
                              <td className="px-3 py-3 font-semibold text-emerald-700">
                                {formatPrice(getMedicineStockValue(medicine))}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}

                {/* PROFIT DETAILS */}
                {activeModal === "profit" && (
                  <>
                    <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-xl bg-emerald-50 p-4">
                        <p className="text-xs text-emerald-700">
                          This Month Profit
                        </p>
                        <p className="mt-2 text-lg font-bold text-emerald-900">
                          {formatPrice(currentMonthProfit)}
                        </p>
                      </div>

                      <div className="rounded-xl bg-blue-50 p-4">
                        <p className="text-xs text-blue-700">
                          Last Month Profit
                        </p>
                        <p className="mt-2 text-lg font-bold text-blue-900">
                          {formatPrice(previousMonthProfit)}
                        </p>
                      </div>

                      <div className="rounded-xl bg-violet-50 p-4">
                        <p className="text-xs text-violet-700">
                          All-Time Gross Profit
                        </p>
                        <p className="mt-2 text-lg font-bold text-violet-900">
                          {formatPrice(totalGrossProfit)}
                        </p>
                      </div>
                    </div>

                    <h3 className="mb-3 font-bold text-gray-800">
                      This Month Business Profit
                    </h3>
                    {renderTransactionRows(currentMonthSales, "sales")}

                    <h3 className="mb-3 mt-6 font-bold text-gray-800">
                      Last Month Business Profit
                    </h3>
                    {renderTransactionRows(previousMonthSales, "sales")}
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default Dashboard;