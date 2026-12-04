
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";

import {
  ArrowLeft,
  UserRound,
  Phone,
  Wallet,
  Banknote,
  Receipt,
  CalendarDays,
  CreditCard,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Clock,
  Search,
  MessageCircle,
} from "lucide-react";

const API_URL = "https://rajputmedicalpos-backend.vercel.app/api";

const money = (value) =>
  `Rs. ${Number(value || 0).toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleString("en-PK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// WhatsApp phone number formatter
const formatWhatsAppNumber = (phone) => {
  let number = String(phone || "").replace(/\D/g, "");

  if (number.startsWith("00")) {
    number = number.slice(2);
  }

  if (number.startsWith("0")) {
    number = "92" + number.slice(1);
  } else if (number.length === 10 && number.startsWith("3")) {
    number = "92" + number;
  }

  return number;
};

const CustomerLedger = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [customer, setCustomer] = useState(null);
  const [sales, setSales] = useState([]);
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({});

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");

  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    paymentMethod: "Cash",
    note: "",
  });

  const token = localStorage.getItem("token");

  const headers = useMemo(
    () => ({
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  const fetchLedger = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(
        `${API_URL}/customers/${id}/ledger`,
        { headers }
      );

      const data = response.data;

      setCustomer(data.customer || data.data?.customer || null);
      setSales(data.sales || data.data?.sales || []);

      setPayments(
        data.paymentHistory ||
        data.payments ||
        data.data?.paymentHistory ||
        data.data?.payments ||
        []
      );

      setSummary(data.summary || data.data?.summary || {});
    } catch (err) {
      console.error("Customer ledger error:", err);

      setError(
        err.response?.data?.message ||
        "Customer ledger load nahi ho saka."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLedger();
  }, [id]);

  const totalCredit =
    Number(summary.totalPurchases || summary.totalCreditAmount) ||
    sales.reduce((sum, sale) => sum + Number(sale.total || 0), 0);

  const totalPaid =
    Number(summary.totalPaid || summary.totalPaidAmount) ||
    sales.reduce((sum, sale) => sum + Number(sale.paidAmount || 0), 0);

  const remaining =
    Number(summary.totalRemaining || summary.outstandingBalance) ||
    sales.reduce(
      (sum, sale) => sum + Number(sale.remainingBalance || 0),
      0
    );

  // WhatsApp complete ledger message
  const sendWhatsAppReminder = () => {
    if (!customer?.phone) {
      setError("Customer ka phone number available nahi hai.");
      return;
    }

    const phone = formatWhatsAppNumber(customer.phone);

    if (phone.length < 10) {
      setError("Customer ka WhatsApp number valid nahi hai.");
      return;
    }

    const message = `
Assalam-o-Alaikum ${customer.name || "Customer"} Sahib,

Rajput Medical Store ki taraf se aapke khate ki details:

Total Purchases: ${money(totalCredit)}
Total Paid: ${money(totalPaid)}
Remaining Udhaar: ${money(remaining)}

${remaining > 0
  ? "Meharbani farma kar apna baqi balance clear kar dein."
  : "Aapka tamam balance clear hai. Shukriya!"}

Shukriya!
Rajput Medical Store
    `.trim();

    const whatsappURL =
      `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

    window.open(whatsappURL, "_blank", "noopener,noreferrer");
  };

  const handlePayment = async (e) => {
    e.preventDefault();

    const amount = Number(paymentForm.amount);

    if (!amount || amount <= 0) {
      setError("Valid payment amount enter karein.");
      return;
    }

    if (amount > remaining) {
      setError("Payment remaining udhaar se zyada nahi ho sakti.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      await axios.post(
        `${API_URL}/customers/${id}/payment`,
        {
          amount,
          paymentMethod: paymentForm.paymentMethod,
          note: paymentForm.note,
        },
        { headers }
      );

      setPaymentForm({
        amount: "",
        paymentMethod: "Cash",
        note: "",
      });

      setSuccess("Payment successfully receive ho gayi.");
      await fetchLedger();
    } catch (err) {
      console.error("Payment error:", err);

      setError(
        err.response?.data?.message ||
        "Payment receive nahi ho saki."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filteredSales = sales.filter((sale) =>
    String(sale.invoice || "")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f8fa] flex items-center justify-center">
        <div className="flex items-center gap-3 text-gray-500">
          <RefreshCw className="animate-spin" size={20} />
          Loading customer ledger...
        </div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="min-h-screen bg-[#f7f8fa] flex flex-col items-center justify-center px-4">
        <AlertCircle size={42} className="text-red-500 mb-3" />

        <h2 className="text-xl font-bold text-gray-800">
          Customer nahi mila
        </h2>

        <button
          onClick={() => navigate("/customers")}
          className="mt-5 rounded-xl bg-[#172b38] px-5 py-3 text-white"
        >
          Back to Customers
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8fa] px-4 py-5 md:px-7 md:py-7">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* HEADER */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/customers")}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 hover:bg-gray-100"
            >
              <ArrowLeft size={20} />
            </button>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[2px] text-[#b58b54]">
                Pharmacy Management
              </p>

              <h1 className="text-2xl font-bold text-[#172b38] md:text-3xl">
                Customer Khata
              </h1>

              <p className="mt-1 text-sm text-gray-500">
                Customer purchases and payment record
              </p>
            </div>
          </div>

          <button
            onClick={fetchLedger}
            className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {/* CUSTOMER INFORMATION */}
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#172b38] text-white">
              <UserRound size={27} />
            </div>

            <div className="flex-1">
              <h2 className="text-xl font-bold text-gray-800">
                {customer.name}
              </h2>

              <div className="mt-2 flex flex-wrap gap-4 text-sm text-gray-500">
                <span className="flex items-center gap-2">
                  <Phone size={15} />
                  {customer.phone}
                </span>

                {customer.email && (
                  <span>{customer.email}</span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-xl bg-red-50 px-5 py-3">
                <p className="text-xs font-semibold text-red-500">
                  Current Udhaar
                </p>

                <p className="mt-1 text-xl font-bold text-red-600">
                  {money(remaining)}
                </p>
              </div>

              {/* WHATSAPP BUTTON */}
              <button
                onClick={sendWhatsAppReminder}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-[#1da851]"
              >
                <MessageCircle size={20} />
                WhatsApp
              </button>
            </div>
          </div>
        </div>

        {/* ALERTS */}
        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            <CheckCircle2 size={18} />
            {success}
          </div>
        )}

        {/* SUMMARY CARDS */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          {[
            {
              title: "Total Purchases",
              value: money(totalCredit),
              icon: Receipt,
              color: "text-blue-600",
              bg: "bg-blue-50",
            },
            {
              title: "Total Paid",
              value: money(totalPaid),
              icon: Banknote,
              color: "text-green-600",
              bg: "bg-green-50",
            },
            {
              title: "Remaining Udhaar",
              value: money(remaining),
              icon: Wallet,
              color: "text-red-600",
              bg: "bg-red-50",
            },
            {
              title: "Total Invoices",
              value: sales.length,
              icon: CreditCard,
              color: "text-[#b58b54]",
              bg: "bg-amber-50",
            },
          ].map((item, index) => {
            const Icon = item.icon;

            return (
              <div
                key={index}
                className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-500">
                    {item.title}
                  </p>

                  <div className={`rounded-xl ${item.bg} p-3 ${item.color}`}>
                    <Icon size={20} />
                  </div>
                </div>

                <h3 className={`mt-4 text-2xl font-bold ${item.color}`}>
                  {item.value}
                </h3>
              </div>
            );
          })}
        </div>

        {/* RECEIVE PAYMENT */}
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-6">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-[#172b38]">
              Receive Customer Payment
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Customer se payment receive kar ke khata update karein.
            </p>
          </div>

          {remaining > 0 ? (
            <form
              onSubmit={handlePayment}
              className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4"
            >
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Payment Amount
                </label>

                <input
                  type="number"
                  min="0.01"
                  max={remaining}
                  step="0.01"
                  required
                  value={paymentForm.amount}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      amount: e.target.value,
                    })
                  }
                  placeholder="Enter amount"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#b58b54]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Payment Method
                </label>

                <select
                  value={paymentForm.paymentMethod}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      paymentMethod: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#b58b54]"
                >
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Note (Optional)
                </label>

                <input
                  type="text"
                  value={paymentForm.note}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      note: e.target.value,
                    })
                  }
                  placeholder="Payment note"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#b58b54]"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#172b38] px-5 py-3 font-semibold text-white hover:bg-[#243f50] disabled:opacity-60"
                >
                  {submitting ? (
                    <RefreshCw size={17} className="animate-spin" />
                  ) : (
                    <Wallet size={17} />
                  )}

                  {submitting ? "Processing..." : "Receive Payment"}
                </button>
              </div>
            </form>
          ) : (
            <div className="rounded-xl bg-green-50 p-4 text-sm font-medium text-green-700">
              <CheckCircle2 className="mr-2 inline" size={18} />
              Is customer ka koi remaining udhaar nahi hai.
            </div>
          )}
        </div>

        {/* SALES HISTORY */}
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#172b38]">
                Purchase History
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Customer ki tamam sales aur outstanding amount
              </p>
            </div>

            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search invoice..."
                className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#b58b54] sm:w-64"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-5 py-4">Invoice</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Total</th>
                  <th className="px-5 py-4">Paid</th>
                  <th className="px-5 py-4">Remaining</th>
                  <th className="px-5 py-4">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredSales.length > 0 ? (
                  filteredSales.map((sale) => {
                    const balance = Number(sale.remainingBalance || 0);

                    return (
                      <tr key={sale._id} className="hover:bg-gray-50">
                        <td className="px-5 py-4 font-semibold text-[#172b38]">
                          {sale.invoice || "—"}
                        </td>

                        <td className="px-5 py-4 text-sm text-gray-500">
                          <span className="flex items-center gap-2">
                            <CalendarDays size={15} />
                            {formatDate(sale.createdAt)}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-sm font-semibold text-gray-800">
                          {money(sale.total)}
                        </td>

                        <td className="px-5 py-4 text-sm font-semibold text-green-600">
                          {money(sale.paidAmount)}
                        </td>

                        <td className="px-5 py-4 text-sm font-bold text-red-600">
                          {money(sale.remainingBalance)}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                              balance <= 0
                                ? "bg-green-50 text-green-700"
                                : balance < Number(sale.total || 0)
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-red-50 text-red-700"
                            }`}
                          >
                            {balance <= 0
                              ? "Paid"
                              : balance < Number(sale.total || 0)
                                ? "Partial"
                                : "Unpaid"}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan="6"
                      className="px-5 py-12 text-center text-sm text-gray-400"
                    >
                      Koi purchase record nahi mila.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* PAYMENT HISTORY */}
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="border-b border-gray-100 p-5">
            <h2 className="text-lg font-bold text-[#172b38]">
              Payment History
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Customer se receive ki gayi payments ka record
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left">
              <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Amount</th>
                  <th className="px-5 py-4">Method</th>
                  <th className="px-5 py-4">Note</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {payments.length > 0 ? (
                  payments.map((payment) => (
                    <tr key={payment._id} className="hover:bg-gray-50">
                      <td className="px-5 py-4 text-sm text-gray-600">
                        <span className="flex items-center gap-2">
                          <Clock size={15} />
                          {formatDate(payment.createdAt)}
                        </span>
                      </td>

                      <td className="px-5 py-4 font-bold text-green-600">
                        {money(payment.amount)}
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-600">
                        {payment.paymentMethod || "Cash"}
                      </td>

                      <td className="px-5 py-4 text-sm text-gray-500">
                        {payment.note || "—"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan="4"
                      className="px-5 py-12 text-center text-sm text-gray-400"
                    >
                      Abhi tak koi payment receive nahi hui.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
};

export default CustomerLedger;
