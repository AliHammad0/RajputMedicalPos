
import React, { useEffect, useMemo, useState } from "react";
import {
  Package, Plus, Search, Trash2, X, ShoppingBag, Truck,
  CalendarDays, Receipt, RefreshCw, LoaderCircle, Wallet,
  Banknote, CreditCard, DollarSign, CheckCircle, AlertCircle,
  Pill, Save
} from "lucide-react";

const PURCHASES_API = "https://rajputmedicalpos-backend.vercel.app/api/purchases";
const SUPPLIERS_API = "https://rajputmedicalpos-backend.vercel.app/api/suppliers";
const MEDICINES_API = "https://rajputmedicalpos-backend.vercel.app/api/medicines";

const MEDICINE_CATEGORIES = [
  "Tablet",
  "Syrup",
  "Antibiotic",
  "Pain Killer",
  "Vitamin",
  "Capsule",
  "Injection",
  "Drops",
  "Cream",
  "Other",
];

const formatPrice = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const getToday = () => {
  const today = new Date();
  return new Date(today.getTime() - today.getTimezoneOffset() * 60000)
    .toISOString().split("T")[0];
};

const formatDate = (date) => {
  if (!date) return "—";
  const parts = String(date).split("T")[0].split("-");
  return parts.length === 3
    ? `${parts[2]}/${parts[1]}/${parts[0]}`
    : date;
};

const getPaymentStatus = (total, paid) => {
  if (paid <= 0) return "Unpaid";
  if (paid >= total) return "Paid";
  return "Partial";
};

const getStatusStyle = (status) => {
  if (status === "Paid") return "bg-emerald-50 text-emerald-700";
  if (status === "Partial") return "bg-amber-50 text-amber-700";
  return "bg-red-50 text-red-700";
};

const emptyMedicine = () => ({
  medicine: "",
  quantity: "",
  purchasePrice: "",
});

const emptyNewMedicine = () => ({
  name: "",
  genericName: "",
  category: "",
  manufacturer: "",
  price: "",
  minStock: "10",
  expiryDate: "",
});

const getResponseData = async (response) => {
  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      result.message || result.error || "Something went wrong."
    );
  }

  return result;
};

const Purchases = () => {
  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [medicines, setMedicines] = useState([]);

  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showMedicineModal, setShowMedicineModal] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [medicineSaving, setMedicineSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");

  const [newMedicine, setNewMedicine] = useState(emptyNewMedicine());
  const [medicineRowIndex, setMedicineRowIndex] = useState(0);

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState(null);
  const [paymentSaving, setPaymentSaving] = useState(false);

  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    paymentMethod: "Cash",
    date: getToday(),
    note: "",
  });

  const [form, setForm] = useState({
    supplier: "",
    items: [emptyMedicine()],
    payment: "Cash",
    paidAmount: "",
    date: getToday(),
  });

  const purchaseTotal = Number(
    form.items.reduce(
      (sum, item) =>
        sum +
        Number(item.quantity || 0) *
        Number(item.purchasePrice || 0),
      0
    ).toFixed(2)
  );

  const effectivePaidAmount =
    form.paidAmount === ""
      ? form.payment === "Credit"
        ? 0
        : purchaseTotal
      : Number(form.paidAmount);

  const remainingBalance = Math.max(
    0,
    Number((purchaseTotal - effectivePaidAmount).toFixed(2))
  );

  const previewPaymentStatus = getPaymentStatus(
    purchaseTotal,
    effectivePaidAmount
  );

  // ============================================
  // FETCH DATA
  // ============================================

  const fetchPurchases = async () => {
    const response = await fetch(PURCHASES_API);
    const result = await getResponseData(response);

    setPurchases(Array.isArray(result.data) ? result.data : []);
  };

  const fetchSuppliers = async () => {
    const response = await fetch(SUPPLIERS_API);
    const result = await getResponseData(response);

    setSuppliers(Array.isArray(result.data) ? result.data : []);
  };

  const fetchMedicines = async () => {
    const response = await fetch(MEDICINES_API);
    const result = await getResponseData(response);

    const list = Array.isArray(result.data) ? result.data : [];

    setMedicines(list);

    return list;
  };

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      await Promise.all([
        fetchPurchases(),
        fetchSuppliers(),
        fetchMedicines(),
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // ============================================
  // PURCHASE FORM
  // ============================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleItemChange = (index, field, value) => {
    setForm((previous) => ({
      ...previous,
      items: previous.items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const addMedicineRow = () => {
    setForm((previous) => ({
      ...previous,
      items: [...previous.items, emptyMedicine()],
    }));
  };

  const removeMedicineRow = (index) => {
    setForm((previous) => ({
      ...previous,
      items: previous.items.filter((_, i) => i !== index),
    }));
  };

  const resetForm = () => {
    setForm({
      supplier: "",
      items: [emptyMedicine()],
      payment: "Cash",
      paidAmount: "",
      date: getToday(),
    });
  };

  const closePurchaseModal = () => {
    if (saving || medicineSaving) return;

    setShowModal(false);
    setShowMedicineModal(false);
    resetForm();
  };

  // ============================================
  // ADD NEW MEDICINE MODAL
  // ============================================

  const openNewMedicineModal = (index) => {
    setMedicineRowIndex(index);
    setNewMedicine(emptyNewMedicine());
    setShowMedicineModal(true);
  };

  const handleNewMedicineChange = (e) => {
    const { name, value } = e.target;

    setNewMedicine((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // ============================================
  // CREATE NEW MEDICINE
  // ============================================

  const handleCreateMedicine = async (e) => {
    e.preventDefault();

    if (!newMedicine.name.trim()) {
      alert("Medicine name is required.");
      return;
    }

    if (!newMedicine.category) {
      alert("Please select medicine category.");
      return;
    }

    if (
      newMedicine.price === "" ||
      !Number.isFinite(Number(newMedicine.price)) ||
      Number(newMedicine.price) <= 0
    ) {
      alert("Please enter a valid selling price.");
      return;
    }

    setMedicineSaving(true);
    setError("");

    try {
      const body = {
        name: newMedicine.name.trim(),
        genericName: newMedicine.genericName.trim(),
        category: newMedicine.category,
        manufacturer: newMedicine.manufacturer.trim(),
        price: Number(newMedicine.price),
        tabletPrice: Number(newMedicine.price),
        stock: 0,
        purchasePrice: 0,
        minStock: Number(newMedicine.minStock || 10),
        expiryDate: newMedicine.expiryDate || null,
      };

      const response = await fetch(MEDICINES_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const result = await getResponseData(response);
      const createdMedicine = result.data;

      if (!createdMedicine?._id) {
        throw new Error(
          "Medicine save hui, lekin medicine ID nahi mili."
        );
      }

      setMedicines((previous) => [
        ...previous.filter(
          (item) => item._id !== createdMedicine._id
        ),
        createdMedicine,
      ]);

      setForm((previous) => ({
        ...previous,
        items: previous.items.map((item, index) =>
          index === medicineRowIndex
            ? {
                ...item,
                medicine: createdMedicine._id,
              }
            : item
        ),
      }));

      setShowMedicineModal(false);
      setNewMedicine(emptyNewMedicine());

      alert(
        "New medicine successfully add ho gayi. Ab quantity aur purchase price enter karein."
      );
    } catch (err) {
      setError(err.message);
      alert(err.message);
    } finally {
      setMedicineSaving(false);
    }
  };

  // ============================================
  // SAVE PURCHASE
  // ============================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.supplier) {
      alert("Please select a supplier.");
      return;
    }

    if (!form.date) {
      alert("Please select purchase date.");
      return;
    }

    if (!form.items.length) {
      alert("Please add at least one medicine.");
      return;
    }

    const invalidItem = form.items.some(
      (item) =>
        !item.medicine ||
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) < 1 ||
        item.purchasePrice === "" ||
        !Number.isFinite(Number(item.purchasePrice)) ||
        Number(item.purchasePrice) <= 0
    );

    if (invalidItem) {
      alert(
        "Har medicine ki quantity aur purchase price sahi enter karein."
      );
      return;
    }

    const medicineIds = form.items.map((item) => item.medicine);

    if (new Set(medicineIds).size !== medicineIds.length) {
      alert("Same medicine ko ek invoice mein dobara add na karein.");
      return;
    }

    if (
      !Number.isFinite(effectivePaidAmount) ||
      effectivePaidAmount < 0 ||
      effectivePaidAmount > purchaseTotal
    ) {
      alert("Paid amount purchase total se zyada nahi ho sakta.");
      return;
    }

    if (purchaseTotal <= 0) {
      alert("Purchase total zero nahi ho sakta.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const body = {
        supplier: form.supplier,

        items: form.items.map((item) => ({
          medicine: item.medicine,
          quantity: Number(item.quantity),
          purchasePrice: Number(item.purchasePrice),
        })),

        payment: form.payment,
        date: form.date,
        paidAmount: effectivePaidAmount,
      };

      const response = await fetch(PURCHASES_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const result = await getResponseData(response);

      alert(result.message || "Purchase saved successfully!");

      resetForm();
      setShowModal(false);

      await Promise.all([
        fetchPurchases(),
        fetchMedicines(),
      ]);
    } catch (err) {
      setError(err.message);
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  // ============================================
  // DELETE PURCHASE
  // ============================================

  const deletePurchase = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this purchase? Stock will also be reversed."
    );

    if (!confirmed) return;

    setDeletingId(id);
    setError("");

    try {
      const response = await fetch(`${PURCHASES_API}/${id}`, {
        method: "DELETE",
      });

      const result = await getResponseData(response);

      alert(result.message || "Purchase deleted successfully!");

      await Promise.all([
        fetchPurchases(),
        fetchMedicines(),
      ]);
    } catch (err) {
      setError(err.message);
      alert(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  // ============================================
  // SUPPLIER PAYMENT
  // ============================================

  const getOutstanding = (purchase) =>
    Number(
      purchase.remainingBalance ??
        Math.max(
          0,
          Number(purchase.total || 0) -
            Number(purchase.paidAmount || 0)
        )
    );

  const openPaymentModal = (purchase) => {
    const remaining = getOutstanding(purchase);

    if (remaining <= 0) {
      alert("This purchase is already fully paid.");
      return;
    }

    setSelectedPurchase(purchase);

    setPaymentForm({
      amount: String(remaining),
      paymentMethod: "Cash",
      date: getToday(),
      note: "",
    });

    setShowPaymentModal(true);
  };

  const closePaymentModal = () => {
    if (paymentSaving) return;

    setShowPaymentModal(false);
    setSelectedPurchase(null);

    setPaymentForm({
      amount: "",
      paymentMethod: "Cash",
      date: getToday(),
      note: "",
    });
  };

  const handlePaymentChange = (e) => {
    const { name, value } = e.target;

    setPaymentForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSupplierPayment = async (e) => {
    e.preventDefault();

    if (!selectedPurchase) return;

    const outstanding = getOutstanding(selectedPurchase);
    const amount = Number(paymentForm.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      alert("Please enter a valid payment amount.");
      return;
    }

    if (amount > outstanding) {
      alert(
        `Payment outstanding balance ${formatPrice(outstanding)} se zyada nahi ho sakti.`
      );
      return;
    }

    if (!paymentForm.date) {
      alert("Please select payment date.");
      return;
    }

    setPaymentSaving(true);
    setError("");

    try {
      const response = await fetch(
        `${PURCHASES_API}/${selectedPurchase._id}/payments`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amount,
            paymentMethod: paymentForm.paymentMethod,
            date: paymentForm.date,
            note: paymentForm.note,
          }),
        }
      );

      const result = await getResponseData(response);

      alert(result.message || "Supplier payment saved successfully!");

      setShowPaymentModal(false);
      setSelectedPurchase(null);

      await fetchPurchases();
    } catch (err) {
      setError(err.message);
      alert(err.message);
    } finally {
      setPaymentSaving(false);
    }
  };

  // ============================================
  // STATISTICS
  // ============================================

  const totalPurchases = purchases.length;

  const totalAmount = purchases.reduce(
    (sum, purchase) =>
      sum + Number(purchase.total || 0),
    0
  );

  const totalPaid = purchases.reduce(
    (sum, purchase) =>
      sum + Number(purchase.paidAmount || 0),
    0
  );

  const totalOutstanding = purchases.reduce(
    (sum, purchase) =>
      sum + getOutstanding(purchase),
    0
  );

  const totalUnits = purchases.reduce(
    (sum, purchase) =>
      sum +
      (purchase.items || []).reduce(
        (itemSum, item) =>
          itemSum + Number(item.quantity || 0),
        0
      ),
    0
  );

  const filteredPurchases = useMemo(() => {
    return purchases.filter((purchase) => {
      const medicineNames = (purchase.items || [])
        .map((item) =>
          item.name ||
          item.medicine?.name ||
          item.medicineName ||
          ""
        )
        .join(" ");

      const searchText = [
        purchase.invoice,
        purchase.supplierName,
        purchase.supplier?.name,
        medicineNames,
        purchase.status,
        purchase.paymentStatus,
        purchase.payment,
        purchase.purchaseType,
      ]
        .join(" ")
        .toLowerCase();

      return searchText.includes(search.toLowerCase());
    });
  }, [purchases, search]);

  const selectedOutstanding = selectedPurchase
    ? getOutstanding(selectedPurchase)
    : 0;

  // ============================================
  // UI
  // ============================================

  return (
    <div className="space-y-6 font-[Arial]">

      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#153b35]">
            Purchases
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage medicine purchases and supplier orders.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            onClick={() => setShowModal(true)}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#153b35] px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus size={19} />
            New Purchase
          </button>
        </div>
      </div>

      {/* ERROR */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>

          <button onClick={() => setError("")}>
            <X size={18} />
          </button>
        </div>
      )}

      {/* STATISTICS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Purchases</p>
              <h2 className="mt-2 text-2xl font-bold text-gray-800">
                {loading ? "..." : totalPurchases}
              </h2>
            </div>

            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <ShoppingBag size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">
                Total Purchase Amount
              </p>
              <h2 className="mt-2 text-xl font-bold text-gray-800">
                {loading ? "..." : formatPrice(totalAmount)}
              </h2>
            </div>

            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
              <Receipt size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Paid</p>
              <h2 className="mt-2 text-xl font-bold text-emerald-700">
                {loading ? "..." : formatPrice(totalPaid)}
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
              <p className="text-sm text-gray-500">
                Supplier Outstanding
              </p>
              <h2 className="mt-2 text-xl font-bold text-red-600">
                {loading ? "..." : formatPrice(totalOutstanding)}
              </h2>
            </div>

            <div className="rounded-xl bg-red-50 p-3 text-red-600">
              <Wallet size={23} />
            </div>
          </div>
        </div>
      </div>

      {/* TOTAL TABLETS */}
      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">
              Total Medicine Units Purchased
            </p>
            <h2 className="mt-2 text-2xl font-bold text-gray-800">
              {loading
                ? "..."
                : totalUnits.toLocaleString("en-PK")}
            </h2>
            <p className="mt-1 text-xs text-gray-400">
              Total tablets purchased
            </p>
          </div>

          <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
            <Package size={23} />
          </div>
        </div>
      </div>

      {/* PURCHASE HISTORY */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold text-gray-800">
              Purchase History
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Each invoice appears only once.
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search purchases..."
              className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1250px] text-left">
            <thead className="bg-gray-50">
              <tr className="text-xs uppercase tracking-wider text-gray-500">
                <th className="px-5 py-4">Invoice</th>
                <th className="px-5 py-4">Supplier</th>
                <th className="px-5 py-4">Medicines</th>
                <th className="px-5 py-4">Total Tablets</th>
                <th className="px-5 py-4">Total</th>
                <th className="px-5 py-4">Paid</th>
                <th className="px-5 py-4">Remaining</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Date</th>
                <th className="px-5 py-4">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="10" className="py-16 text-center">
                    <LoaderCircle
                      className="mx-auto animate-spin text-[#153b35]"
                      size={30}
                    />
                    <p className="mt-3 text-sm text-gray-500">
                      Loading purchases...
                    </p>
                  </td>
                </tr>
              ) : filteredPurchases.length > 0 ? (
                filteredPurchases.map((purchase) => {
                  const items = purchase.items || [];

                  const units = items.reduce(
                    (sum, item) =>
                      sum + Number(item.quantity || 0),
                    0
                  );

                  const paid = Number(purchase.paidAmount || 0);
                  const remaining = getOutstanding(purchase);

                  const paymentStatus =
                    purchase.paymentStatus ||
                    getPaymentStatus(
                      Number(purchase.total || 0),
                      paid
                    );

                  return (
                    <tr
                      key={purchase._id}
                      className="text-sm hover:bg-gray-50"
                    >
                      <td className="px-5 py-4 font-semibold text-[#153b35]">
                        <div>{purchase.invoice || "—"}</div>
                        {purchase.purchaseType &&
                          purchase.purchaseType !== "Regular" && (
                            <span className="mt-1 inline-block rounded-full bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">
                              {purchase.purchaseType}
                            </span>
                          )}
                      </td>

                      <td className="px-5 py-4 text-gray-700">
                        {purchase.supplierName ||
                          purchase.supplier?.name ||
                          "Unknown Supplier"}
                      </td>

                      <td className="max-w-[280px] px-5 py-4">
                        <div className="space-y-1">
                          {items.map((item, index) => (
                            <div
                              key={item._id || index}
                              className="text-gray-700"
                            >
                              <span className="font-medium">
                                {item.name ||
                                  item.medicine?.name ||
                                  item.medicineName ||
                                  "Unknown Medicine"}
                              </span>

                              <span className="ml-2 text-xs text-gray-400">
                                × {item.quantity}
                              </span>
                            </div>
                          ))}
                        </div>
                      </td>

                      <td className="px-5 py-4 font-medium text-gray-700">
                        {units.toLocaleString("en-PK")}
                      </td>

                      <td className="px-5 py-4 font-semibold text-gray-800">
                        {formatPrice(purchase.total)}
                      </td>

                      <td className="px-5 py-4 font-semibold text-emerald-700">
                        {formatPrice(paid)}
                      </td>

                      <td className="px-5 py-4 font-semibold text-red-600">
                        {formatPrice(remaining)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(paymentStatus)}`}
                        >
                          {paymentStatus}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-gray-500">
                        {formatDate(purchase.date)}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          {remaining > 0 ? (
                            <button
                              onClick={() => openPaymentModal(purchase)}
                              className="flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              <DollarSign size={15} />
                              Pay Now
                            </button>
                          ) : (
                            <span className="flex items-center gap-1 whitespace-nowrap rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                              <CheckCircle size={14} />
                              Paid
                            </span>
                          )}

                          <button
                            onClick={() => deletePurchase(purchase._id)}
                            disabled={deletingId === purchase._id}
                            className="rounded-lg p-2 text-red-500 hover:bg-red-50 disabled:opacity-50"
                            title="Delete purchase"
                          >
                            {deletingId === purchase._id ? (
                              <LoaderCircle
                                size={17}
                                className="animate-spin"
                              />
                            ) : (
                              <Trash2 size={17} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan="10"
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    No purchases found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* NEW PURCHASE MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-5">
          <div className="my-auto w-full max-w-3xl rounded-2xl bg-white shadow-2xl">

            <div className="flex items-center justify-between border-b border-gray-100 p-5">
              <div>
                <h2 className="text-lg font-bold text-[#153b35]">
                  Add New Purchase
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Add multiple medicines in one purchase invoice.
                </p>
              </div>

              <button
                type="button"
                onClick={closePurchaseModal}
                disabled={saving || medicineSaving}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
              >
                <X size={22} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="max-h-[80vh] space-y-5 overflow-y-auto p-5"
            >
              {/* SUPPLIER */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Supplier
                </label>

                <div className="relative">
                  <Truck
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <select
                    name="supplier"
                    value={form.supplier}
                    onChange={handleChange}
                    required
                    className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
                  >
                    <option value="">Select Supplier</option>

                    {suppliers.map((supplier) => (
                      <option key={supplier._id} value={supplier._id}>
                        {supplier.name || supplier.companyName}
                      </option>
                    ))}
                  </select>
                </div>

                {suppliers.length === 0 && (
                  <p className="mt-1 text-xs text-red-500">
                    No suppliers found. Please add a supplier first.
                  </p>
                )}
              </div>

              {/* MEDICINES HEADER */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-bold text-gray-800">
                    Purchase Medicines
                  </h3>
                  <p className="mt-1 text-xs text-gray-500">
                    Quantity aur price individual tablets ke hisaab se enter karein.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={addMedicineRow}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#153b35] px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <Plus size={17} />
                  Add Medicine
                </button>
              </div>

              {medicines.length === 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle
                      size={20}
                      className="mt-0.5 text-amber-600"
                    />
                    <div>
                      <p className="font-semibold text-amber-800">
                        Medicine list is empty
                      </p>
                      <p className="mt-1 text-sm text-amber-700">
                        Aap yahan se new medicine add kar sakte hain.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* MEDICINE ROWS */}
              <div className="space-y-3">
                {form.items.map((item, index) => {
                  const selectedMedicine = medicines.find(
                    (medicine) => medicine._id === item.medicine
                  );

                  const subtotal =
                    Number(item.quantity || 0) *
                    Number(item.purchasePrice || 0);

                  return (
                    <div
                      key={index}
                      className="rounded-xl border border-gray-200 bg-gray-50 p-4"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <h4 className="text-sm font-bold text-[#153b35]">
                          Medicine #{index + 1}
                        </h4>

                        <button
                          type="button"
                          onClick={() => removeMedicineRow(index)}
                          disabled={form.items.length === 1}
                          className="flex items-center gap-1 rounded-lg p-2 text-red-500 hover:bg-red-50 disabled:opacity-30"
                        >
                          <Trash2 size={16} />
                          <span className="text-xs font-semibold">
                            Remove
                          </span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                        <div className="md:col-span-3">
                          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <label className="block text-xs font-semibold text-gray-600">
                              Medicine Name
                            </label>

                            <button
                              type="button"
                              onClick={() => openNewMedicineModal(index)}
                              className="flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                            >
                              <Plus size={15} />
                              Add New Medicine
                            </button>
                          </div>

                          <div className="relative">
                            <Package
                              size={17}
                              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                            />

                            <select
                              value={item.medicine}
                              onChange={(e) =>
                                handleItemChange(
                                  index,
                                  "medicine",
                                  e.target.value
                                )
                              }
                              required
                              className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
                            >
                              <option value="">Select Medicine</option>

                              {medicines.map((medicine) => (
                                <option
                                  key={medicine._id}
                                  value={medicine._id}
                                  disabled={form.items.some(
                                    (other, otherIndex) =>
                                      otherIndex !== index &&
                                      other.medicine === medicine._id
                                  )}
                                >
                                  {medicine.name} — Stock: {medicine.stock || 0}
                                </option>
                              ))}
                            </select>
                          </div>

                          {selectedMedicine && (
                            <p className="mt-1 text-xs text-gray-500">
                              Current stock: {selectedMedicine.stock || 0} tablets
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="mb-2 block text-xs font-semibold text-gray-600">
                            Quantity (Tablets)
                          </label>

                          <input
                            type="number"
                            min="1"
                            step="1"
                            value={item.quantity}
                            onChange={(e) =>
                              handleItemChange(
                                index,
                                "quantity",
                                e.target.value
                              )
                            }
                            placeholder="Enter tablets"
                            required
                            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-500"
                          />
                        </div>

                        <div>
                          <label className="mb-2 block text-xs font-semibold text-gray-600">
                            Price Per Tablet (Rs.)
                          </label>

                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={item.purchasePrice}
                            onChange={(e) =>
                              handleItemChange(
                                index,
                                "purchasePrice",
                                e.target.value
                              )
                            }
                            placeholder="Unit price"
                            required
                            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-500"
                          />
                        </div>

                        <div>
                          <label className="mb-2 block text-xs font-semibold text-gray-600">
                            Subtotal
                          </label>

                          <div className="flex h-[46px] items-center rounded-xl border border-gray-200 bg-white px-4 text-sm font-bold text-emerald-700">
                            {formatPrice(subtotal)}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={addMedicineRow}
                className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-emerald-300 py-3 text-sm font-semibold text-emerald-700 hover:border-emerald-500 hover:bg-emerald-50"
              >
                <Plus size={18} />
                Add Another Medicine
              </button>

              {/* PAYMENT TYPE */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Payment Type
                </label>

                <div className="relative">
                  <CreditCard
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <select
                    name="payment"
                    value={form.payment}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Credit">Credit</option>
                    <option value="Bank">Bank</option>
                  </select>
                </div>
              </div>

              {/* PAID AMOUNT */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Amount Paid Now (Rs.)
                </label>

                <div className="relative">
                  <Banknote
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type="number"
                    name="paidAmount"
                    min="0"
                    max={purchaseTotal}
                    step="0.01"
                    value={form.paidAmount}
                    onChange={handleChange}
                    placeholder={
                      form.payment === "Credit"
                        ? "0 for full credit"
                        : "Leave empty for full payment"
                    }
                    className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                <p className="mt-1 text-xs text-gray-500">
                  Partial payment ke liye jitne paise diye hain woh enter karein.
                </p>
              </div>

              {/* PURCHASE DATE */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Purchase Date
                </label>

                <div className="relative">
                  <CalendarDays
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type="date"
                    name="date"
                    value={form.date}
                    onChange={handleChange}
                    required
                    className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* SUMMARY */}
              <div className="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Total Medicines</span>
                  <span className="font-bold text-gray-800">
                    {form.items.filter((item) => item.medicine).length}
                  </span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-gray-600">
                    Total Purchase
                  </span>
                  <span className="font-bold text-gray-800">
                    {formatPrice(purchaseTotal)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-gray-600">
                    Paid Amount
                  </span>
                  <span className="font-bold text-emerald-700">
                    {formatPrice(effectivePaidAmount)}
                  </span>
                </div>

                <div className="flex items-center justify-between border-t border-gray-200 pt-3 text-sm">
                  <span className="font-semibold text-gray-700">
                    Remaining Balance
                  </span>
                  <span className="text-lg font-bold text-red-600">
                    {formatPrice(remainingBalance)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-600">
                    Payment Status
                  </span>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${getStatusStyle(previewPaymentStatus)}`}
                  >
                    {previewPaymentStatus}
                  </span>
                </div>
              </div>

              {/* BUTTONS */}
              <div className="flex gap-3 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={closePurchaseModal}
                  disabled={saving || medicineSaving}
                  className="w-1/2 rounded-xl border border-gray-200 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    saving ||
                    medicineSaving ||
                    suppliers.length === 0 ||
                    medicines.length === 0 ||
                    purchaseTotal <= 0 ||
                    !Number.isFinite(effectivePaidAmount) ||
                    effectivePaidAmount < 0 ||
                    effectivePaidAmount > purchaseTotal
                  }
                  className="flex w-1/2 items-center justify-center gap-2 rounded-xl bg-[#153b35] py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <LoaderCircle size={17} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Plus size={17} />
                      Save Purchase
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD NEW MEDICINE MODAL */}
      {showMedicineModal && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-black/60 p-3 sm:p-5">
          <div className="my-auto w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">

            {/* MODAL HEADER */}
            <div className="flex items-center justify-between border-b border-gray-100 bg-[#153b35] p-5">
              <div className="flex items-center gap-3 text-white">
                <div className="rounded-xl bg-white/10 p-2">
                  <Pill size={22} />
                </div>

                <div>
                  <h2 className="text-lg font-bold">
                    Add New Medicine
                  </h2>
                  <p className="mt-1 text-xs text-emerald-100">
                    Create medicine directly in Purchases
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowMedicineModal(false)}
                disabled={medicineSaving}
                className="rounded-lg p-2 text-white/80 hover:bg-white/10"
              >
                <X size={21} />
              </button>
            </div>

            {/* NEW MEDICINE FORM */}
            <form
              onSubmit={handleCreateMedicine}
              className="max-h-[75vh] space-y-4 overflow-y-auto p-5"
            >
              <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800">
                New medicine ka initial stock zero hoga. Purchase save karne par tablets stock mein add hongi.
              </div>

              {/* MEDICINE NAME */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Medicine Name *
                </label>

                <input
                  name="name"
                  value={newMedicine.name}
                  onChange={handleNewMedicineChange}
                  required
                  placeholder="e.g. Panadol"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              {/* GENERIC NAME */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Generic Name
                </label>

                <input
                  name="genericName"
                  value={newMedicine.genericName}
                  onChange={handleNewMedicineChange}
                  placeholder="e.g. Paracetamol"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                {/* CATEGORY DROPDOWN */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Category *
                  </label>

                  <select
                    name="category"
                    value={newMedicine.category}
                    onChange={handleNewMedicineChange}
                    required
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  >
                    <option value="">
                      Select Category
                    </option>

                    {MEDICINE_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                {/* MANUFACTURER */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Manufacturer
                  </label>

                  <input
                    name="manufacturer"
                    value={newMedicine.manufacturer}
                    onChange={handleNewMedicineChange}
                    placeholder="Company name"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                {/* SELLING PRICE */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Selling Price (Rs.) *
                  </label>

                  <input
                    type="number"
                    name="price"
                    min="0.01"
                    step="0.01"
                    value={newMedicine.price}
                    onChange={handleNewMedicineChange}
                    required
                    placeholder="Per tablet"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-emerald-500"
                  />

                  <p className="mt-1 text-xs text-gray-400">
                    Per tablet selling price
                  </p>
                </div>

                {/* MINIMUM STOCK */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Minimum Stock Alert
                  </label>

                  <input
                    type="number"
                    name="minStock"
                    min="0"
                    step="1"
                    value={newMedicine.minStock}
                    onChange={handleNewMedicineChange}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                {/* EXPIRY DATE */}
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Expiry Date
                  </label>

                  <input
                    type="date"
                    name="expiryDate"
                    value={newMedicine.expiryDate}
                    onChange={handleNewMedicineChange}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* FORM BUTTONS */}
              <div className="flex gap-3 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowMedicineModal(false)}
                  disabled={medicineSaving}
                  className="w-1/2 rounded-xl border border-gray-200 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={medicineSaving}
                  className="flex w-1/2 items-center justify-center gap-2 rounded-xl bg-[#153b35] py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {medicineSaving ? (
                    <>
                      <LoaderCircle size={17} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={17} />
                      Save Medicine
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PAY SUPPLIER MODAL */}
      {showPaymentModal && selectedPurchase && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-black/60 p-3 sm:p-5">
          <div className="my-auto w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">

            <div className="flex items-center justify-between border-b border-gray-100 bg-[#153b35] p-5">
              <div>
                <div className="flex items-center gap-2 text-white">
                  <Wallet size={21} />
                  <h2 className="text-lg font-bold">
                    Pay Supplier
                  </h2>
                </div>

                <p className="mt-1 text-xs text-emerald-100">
                  Record a payment against this purchase invoice.
                </p>
              </div>

              <button
                type="button"
                onClick={closePaymentModal}
                disabled={paymentSaving}
                className="rounded-lg p-2 text-white/70 hover:bg-white/10"
              >
                <X size={21} />
              </button>
            </div>

            <form
              onSubmit={handleSupplierPayment}
              className="max-h-[80vh] space-y-5 overflow-y-auto p-5"
            >
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-gray-500">
                    Invoice Number
                  </span>
                  <span className="text-sm font-bold text-[#153b35]">
                    {selectedPurchase.invoice || "—"}
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="text-xs text-gray-500">
                    Supplier
                  </span>
                  <span className="text-sm font-semibold text-gray-800">
                    {selectedPurchase.supplierName ||
                      selectedPurchase.supplier?.name ||
                      "Unknown Supplier"}
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="text-xs text-gray-500">
                    Purchase Total
                  </span>
                  <span className="text-sm font-semibold text-gray-800">
                    {formatPrice(selectedPurchase.total)}
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="text-xs text-gray-500">
                    Already Paid
                  </span>
                  <span className="text-sm font-semibold text-emerald-700">
                    {formatPrice(selectedPurchase.paidAmount)}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-gray-200 pt-4">
                  <span className="text-sm font-bold text-gray-700">
                    Outstanding Balance
                  </span>
                  <span className="text-xl font-bold text-red-600">
                    {formatPrice(selectedOutstanding)}
                  </span>
                </div>
              </div>

              {/* PAYMENT AMOUNT */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Payment Amount (Rs.)
                </label>

                <div className="relative">
                  <Banknote
                    size={19}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type="number"
                    name="amount"
                    min="0.01"
                    max={selectedOutstanding}
                    step="0.01"
                    value={paymentForm.amount}
                    onChange={handlePaymentChange}
                    required
                    placeholder="Enter payment amount"
                    className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-lg font-bold text-gray-800 outline-none focus:border-emerald-500"
                  />
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setPaymentForm((previous) => ({
                      ...previous,
                      amount: String(selectedOutstanding),
                    }))
                  }
                  className="mt-2 text-xs font-semibold text-emerald-700 hover:underline"
                >
                  Pay Full Outstanding ({formatPrice(selectedOutstanding)})
                </button>

                {Number(paymentForm.amount) > 0 &&
                  Number(paymentForm.amount) <= selectedOutstanding && (
                    <div className="mt-3 rounded-lg bg-emerald-50 p-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">
                          Remaining After Payment
                        </span>

                        <span className="font-bold text-emerald-700">
                          {formatPrice(
                            Math.max(
                              0,
                              selectedOutstanding -
                                Number(paymentForm.amount)
                            )
                          )}
                        </span>
                      </div>
                    </div>
                  )}
              </div>

              {/* PAYMENT METHOD */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Payment Method
                </label>

                <div className="relative">
                  <CreditCard
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <select
                    name="paymentMethod"
                    value={paymentForm.paymentMethod}
                    onChange={handlePaymentChange}
                    required
                    className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Bank">Bank</option>
                  </select>
                </div>
              </div>

              {/* PAYMENT DATE */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Payment Date
                </label>

                <div className="relative">
                  <CalendarDays
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type="date"
                    name="date"
                    value={paymentForm.date}
                    onChange={handlePaymentChange}
                    required
                    className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* NOTE */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Note (Optional)
                </label>

                <textarea
                  name="note"
                  value={paymentForm.note}
                  onChange={handlePaymentChange}
                  rows="3"
                  placeholder="Payment details..."
                  className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              {/* PAYMENT BUTTONS */}
              <div className="flex gap-3 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={closePaymentModal}
                  disabled={paymentSaving}
                  className="w-1/2 rounded-xl border border-gray-200 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    paymentSaving ||
                    !paymentForm.amount ||
                    Number(paymentForm.amount) <= 0 ||
                    Number(paymentForm.amount) > selectedOutstanding
                  }
                  className="flex w-1/2 items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {paymentSaving ? (
                    <>
                      <LoaderCircle size={17} className="animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <CheckCircle size={17} />
                      Save Payment
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Purchases;
