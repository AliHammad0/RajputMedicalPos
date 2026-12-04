
import { useEffect, useMemo, useState } from "react";
import {
  Pill, Plus, Search, Filter, Edit, Trash2, AlertTriangle,
  Package, X, ImagePlus, CalendarDays, Barcode, RefreshCw,
  Image, ChevronDown, Building2, Layers, TrendingUp,
  CheckCircle2, Save, Boxes
} from "lucide-react";

const API_URL = "https://rajputmedicalpos-backend.vercel.app/api/medicines";

const categories = [
  "Tablet", "Syrup", "Antibiotic", "Pain Killer", "Vitamin",
  "Capsule", "Injection", "Drops", "Cream", "Other",
];

const emptyForm = {
  name: "",
  genericName: "",
  category: "Tablet",
  manufacturer: "",
  batchNumber: "",
  price: "",
  tabletPrice: "",
  tabletsPerStrip: "10",
  stripPrice: "",
  purchasePrice: "",
  stock: "",
  minStock: "10",
  expiryDate: "",
  barcode: "",
  image: "",
  description: "",
  status: "Active",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 font-[Arial]";

const labelClass = "text-xs font-semibold text-slate-600";

const getTabletPrice = (medicine) => {
  const tabletPrice = Number(medicine.tabletPrice);
  const oldPrice = Number(medicine.price);

  return tabletPrice > 0 ? tabletPrice : oldPrice > 0 ? oldPrice : 0;
};

const getStripPrice = (medicine) => {
  const stripPrice = Number(medicine.stripPrice);

  return stripPrice > 0
    ? stripPrice
    : getTabletPrice(medicine) * Number(medicine.tabletsPerStrip || 10);
};

const formatPrice = (value) =>
  Number(value || 0).toLocaleString("en-PK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

function Medicines() {
  const [medicines, setMedicines] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState({ ...emptyForm });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchMedicines = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to load medicines");
      }

      setMedicines(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      setError(err.message || "Unable to connect to server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedicines();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleTabletPriceChange = (e) => {
    const value = e.target.value;

    setFormData((prev) => ({
      ...prev,
      tabletPrice: value,
      price: value,
      stripPrice:
        value !== "" && Number(prev.tabletsPerStrip) > 0
          ? String(Number(value) * Number(prev.tabletsPerStrip))
          : prev.stripPrice,
    }));
  };

  const handleStripCountChange = (e) => {
    const value = e.target.value;

    setFormData((prev) => ({
      ...prev,
      tabletsPerStrip: value,
      stripPrice:
        prev.tabletPrice !== "" && Number(value) > 0
          ? String(Number(prev.tabletPrice) * Number(value))
          : prev.stripPrice,
    }));
  };

  const filteredMedicines = useMemo(() => {
    return medicines.filter((medicine) => {
      const text = search.toLowerCase().trim();

      const matchesSearch =
        medicine.name?.toLowerCase().includes(text) ||
        medicine.genericName?.toLowerCase().includes(text) ||
        medicine.manufacturer?.toLowerCase().includes(text) ||
        medicine.batchNumber?.toLowerCase().includes(text) ||
        medicine.barcode?.toLowerCase().includes(text);

      const matchesCategory =
        category === "All" || medicine.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [medicines, search, category]);

  const totalStock = medicines.reduce(
    (sum, item) => sum + Number(item.stock || 0),
    0
  );

  const lowStock = medicines.filter(
    (item) => Number(item.stock) <= Number(item.minStock ?? 10)
  ).length;

  const totalValue = medicines.reduce(
    (sum, item) =>
      sum + Number(item.purchasePrice || 0) * Number(item.stock || 0),
    0
  );

  const openAddForm = () => {
    setEditId(null);
    setFormData({ ...emptyForm });
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const tabletPrice = Number(formData.tabletPrice);
      const tabletsPerStrip = Number(formData.tabletsPerStrip);
      const stripPrice = Number(formData.stripPrice);
      const stock = Number(formData.stock);
      const purchasePrice = Number(formData.purchasePrice || 0);
      const minStock = Number(formData.minStock || 10);

      if (!formData.name.trim()) {
        throw new Error("Medicine name is required");
      }

      if (!Number.isFinite(tabletPrice) || tabletPrice <= 0) {
        throw new Error("Tablet price must be greater than 0");
      }

      if (!Number.isInteger(tabletsPerStrip) || tabletsPerStrip < 1) {
        throw new Error("Tablets per strip must be at least 1");
      }

      if (!Number.isFinite(stripPrice) || stripPrice <= 0) {
        throw new Error("Strip price must be greater than 0");
      }

      if (!Number.isInteger(stock) || stock < 0) {
        throw new Error("Stock must be a whole number of tablets");
      }

      if (!Number.isFinite(purchasePrice) || purchasePrice < 0) {
        throw new Error("Enter a valid purchase price");
      }

      if (!Number.isInteger(minStock) || minStock < 0) {
        throw new Error("Minimum stock must be a valid whole number");
      }

      const medicineData = {
        name: formData.name.trim(),
        genericName: formData.genericName.trim(),
        category: formData.category,
        manufacturer: formData.manufacturer.trim(),
        batchNumber: formData.batchNumber.trim(),
        price: tabletPrice,
        tabletPrice,
        tabletsPerStrip,
        stripPrice,
        purchasePrice,
        stock,
        minStock,
        expiryDate: formData.expiryDate || null,
        barcode: formData.barcode.trim(),
        image: formData.image.trim(),
        description: formData.description.trim(),
        status: formData.status,
      };

      if (medicineData.image) {
        try {
          const imageUrl = new URL(medicineData.image);

          if (!["http:", "https:"].includes(imageUrl.protocol)) {
            throw new Error();
          }
        } catch {
          throw new Error("Please enter a valid image URL");
        }
      }

      const response = await fetch(
        editId ? `${API_URL}/${editId}` : API_URL,
        {
          method: editId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(medicineData),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Medicine could not be saved");
      }

      const wasEditing = Boolean(editId);

      await fetchMedicines();

      setShowForm(false);
      setEditId(null);
      setFormData({ ...emptyForm });

      setSuccess(
        wasEditing
          ? "Medicine updated successfully"
          : "Medicine added successfully"
      );
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (medicine) => {
    const tabletsPerStrip = Number(medicine.tabletsPerStrip) || 10;
    const tabletPrice = getTabletPrice(medicine);

    setEditId(medicine._id);

    setFormData({
      name: medicine.name || "",
      genericName: medicine.genericName || "",
      category: medicine.category || "Tablet",
      manufacturer: medicine.manufacturer || "",
      batchNumber: medicine.batchNumber || "",
      price: String(tabletPrice),
      tabletPrice: String(tabletPrice),
      tabletsPerStrip: String(tabletsPerStrip),
      stripPrice: String(getStripPrice(medicine)),
      purchasePrice: String(medicine.purchasePrice ?? ""),
      stock: String(medicine.stock ?? 0),
      minStock: String(medicine.minStock ?? 10),
      expiryDate: medicine.expiryDate
        ? new Date(medicine.expiryDate).toISOString().slice(0, 10)
        : "",
      barcode: medicine.barcode || "",
      image: medicine.image || "",
      description: medicine.description || "",
      status: medicine.status || "Active",
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this medicine?")) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Medicine could not be deleted");
      }

      setMedicines((prev) => prev.filter((item) => item._id !== id));
      setSuccess("Medicine deleted successfully");
    } catch (err) {
      setError(err.message || "Unable to delete medicine");
    }
  };

  const getStatus = (medicine) => {
    if (
      medicine.expiryDate &&
      new Date(medicine.expiryDate) < new Date()
    ) {
      return { label: "Expired", className: "bg-red-50 text-red-600" };
    }

    if (medicine.status === "Inactive") {
      return { label: "Inactive", className: "bg-slate-100 text-slate-600" };
    }

    if (Number(medicine.stock) <= Number(medicine.minStock ?? 10)) {
      return { label: "Low Stock", className: "bg-amber-50 text-amber-700" };
    }

    return { label: "Available", className: "bg-emerald-50 text-emerald-700" };
  };

  const closeForm = () => {
    if (saving) return;
    setShowForm(false);
  };

  return (
    <div className="min-w-0 space-y-5 pb-8 font-[Arial]">

      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            INVENTORY MANAGEMENT
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
            Medicines
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage your pharmacy stock, prices and medicine details.
          </p>
        </div>

        <button
          onClick={openAddForm}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#153b35] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#205448] sm:w-auto"
        >
          <Plus size={18} />
          Add Medicine
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button onClick={() => setError("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <span>{success}</span>
          <button onClick={() => setSuccess("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
        {[
          {
            label: "Total Medicines",
            value: medicines.length,
            icon: Pill,
            color: "bg-emerald-50 text-emerald-700",
            note: "Registered products",
          },
          {
            label: "Total Tablets",
            value: totalStock.toLocaleString("en-PK"),
            icon: Package,
            color: "bg-blue-50 text-blue-700",
            note: "Available units",
          },
          {
            label: "Low Stock",
            value: lowStock,
            icon: AlertTriangle,
            color: "bg-amber-50 text-amber-700",
            note: "Need restocking",
          },
          {
            label: "Stock Value",
            value: `Rs. ${formatPrice(totalValue)}`,
            icon: TrendingUp,
            color: "bg-violet-50 text-violet-700",
            note: "Purchase value",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 sm:text-sm">
                  {item.label}
                </span>

                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.color}`}>
                  <Icon size={18} />
                </div>
              </div>

              <h2 className="mt-3 break-words text-xl font-bold tracking-tight text-slate-800 sm:text-2xl">
                {item.value}
              </h2>

              <p className="mt-1 text-[11px] text-slate-400 sm:text-xs">
                {item.note}
              </p>
            </div>
          );
        })}
      </div>

      {/* Search and filters */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, barcode, batch or company..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-600/10 font-[Arial]"
            />
          </div>

          <div className="relative lg:w-56">
            <Filter
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-9 text-sm text-slate-600 outline-none focus:border-emerald-600 font-[Arial]"
            >
              <option value="All">All Categories</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <ChevronDown
              size={15}
              className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
          </div>

          <button
            onClick={fetchMedicines}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            Showing <strong className="text-slate-600">{filteredMedicines.length}</strong> of{" "}
            <strong className="text-slate-600">{medicines.length}</strong> medicines
          </span>

          {(search || category !== "All") && (
            <button
              onClick={() => {
                setSearch("");
                setCategory("All");
              }}
              className="font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm lg:block">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="font-bold text-slate-800">Medicine Inventory</h3>
            <p className="mt-1 text-xs text-slate-400">
              Complete stock and pricing overview
            </p>
          </div>

          <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
            {filteredMedicines.length} Records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-4">Medicine</th>
                <th className="px-4 py-4">Category</th>
                <th className="px-4 py-4">Stock</th>
                <th className="px-4 py-4">Strip</th>
                <th className="px-4 py-4">Tablet Price</th>
                <th className="px-4 py-4">Strip Price</th>
                <th className="px-4 py-4">Expiry</th>
                <th className="px-4 py-4">Status</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="9" className="py-16 text-center text-sm text-slate-400">
                    Loading medicines...
                  </td>
                </tr>
              ) : filteredMedicines.length ? (
                filteredMedicines.map((medicine) => {
                  const tabletsPerStrip = Number(medicine.tabletsPerStrip) || 10;
                  const stock = Number(medicine.stock || 0);
                  const fullStrips = Math.floor(stock / tabletsPerStrip);
                  const loose = stock % tabletsPerStrip;
                  const status = getStatus(medicine);

                  return (
                    <tr key={medicine._id} className="transition hover:bg-slate-50/80">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {medicine.image ? (
                            <img
                              src={medicine.image}
                              alt={medicine.name}
                              className="h-11 w-11 rounded-xl border border-slate-100 object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
                            />
                          ) : (
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                              <Pill size={20} />
                            </div>
                          )}

                          <div className="min-w-0">
                            <p className="max-w-[190px] truncate text-sm font-semibold text-slate-800">
                              {medicine.name}
                            </p>
                            <p className="mt-1 max-w-[190px] truncate text-xs text-slate-400">
                              {medicine.genericName || medicine.manufacturer || "No details"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4 text-sm text-slate-500">
                        {medicine.category}
                      </td>

                      <td className="px-4 py-4">
                        <p className={`text-sm font-bold ${stock <= Number(medicine.minStock ?? 10) ? "text-amber-600" : "text-slate-800"}`}>
                          {stock} tablets
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {fullStrips} strips + {loose} loose
                        </p>
                      </td>

                      <td className="px-4 py-4 text-sm text-slate-600">
                        {tabletsPerStrip} tablets
                      </td>

                      <td className="px-4 py-4 text-sm font-semibold text-slate-700">
                        Rs. {formatPrice(getTabletPrice(medicine))}
                      </td>

                      <td className="px-4 py-4 text-sm font-semibold text-slate-700">
                        Rs. {formatPrice(getStripPrice(medicine))}
                      </td>

                      <td className="px-4 py-4 text-sm text-slate-500">
                        {medicine.expiryDate
                          ? new Date(medicine.expiryDate).toLocaleDateString()
                          : "—"}
                      </td>

                      <td className="px-4 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${status.className}`}>
                          {status.label}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => handleEdit(medicine)}
                            title="Edit medicine"
                            className="rounded-lg border border-blue-100 bg-blue-50 p-2 text-blue-600 transition hover:bg-blue-100"
                          >
                            <Edit size={15} />
                          </button>

                          <button
                            onClick={() => handleDelete(medicine._id)}
                            title="Delete medicine"
                            className="rounded-lg border border-red-100 bg-red-50 p-2 text-red-600 transition hover:bg-red-100"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="9" className="py-16 text-center">
                    <Pill size={30} className="mx-auto text-slate-300" />
                    <p className="mt-3 text-sm font-semibold text-slate-600">
                      No medicines found
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Try another search or add a new medicine.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile and tablet cards */}
      <div className="space-y-3 lg:hidden">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-bold text-slate-800">Medicine List</h3>
          <span className="text-xs text-slate-400">
            {filteredMedicines.length} results
          </span>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-400">
            Loading medicines...
          </div>
        ) : filteredMedicines.length ? (
          filteredMedicines.map((medicine) => {
            const tabletsPerStrip = Number(medicine.tabletsPerStrip) || 10;
            const stock = Number(medicine.stock || 0);
            const status = getStatus(medicine);

            return (
              <div
                key={medicine._id}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  {medicine.image ? (
                    <img
                      src={medicine.image}
                      alt={medicine.name}
                      className="h-14 w-14 shrink-0 rounded-xl border border-slate-100 object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <Pill size={24} />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="break-words text-sm font-bold text-slate-800">
                        {medicine.name}
                      </h4>
                      <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${status.className}`}>
                        {status.label}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-slate-400">
                      {medicine.genericName || medicine.category}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      {medicine.manufacturer || "Company not specified"}
                    </p>
                  </div>
                </div>

                <div className="my-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3">
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      Available Stock
                    </p>
                    <p className={`mt-1 text-sm font-bold ${stock <= Number(medicine.minStock ?? 10) ? "text-amber-600" : "text-slate-800"}`}>
                      {stock} tablets
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      {Math.floor(stock / tabletsPerStrip)} strips + {stock % tabletsPerStrip} loose
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      Strip Size
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-800">
                      {tabletsPerStrip} tablets
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      Batch: {medicine.batchNumber || "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      Tablet Price
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-800">
                      Rs. {formatPrice(getTabletPrice(medicine))}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      Full Strip Price
                    </p>
                    <p className="mt-1 text-sm font-bold text-emerald-700">
                      Rs. {formatPrice(getStripPrice(medicine))}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <p className="min-w-0 truncate text-[11px] text-slate-400">
                    Expiry: {medicine.expiryDate
                      ? new Date(medicine.expiryDate).toLocaleDateString()
                      : "Not specified"}
                  </p>

                  <div className="flex shrink-0 gap-2">
                    <button
                      onClick={() => handleEdit(medicine)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700"
                    >
                      <Edit size={14} />
                      Edit
                    </button>

                    <button
                      onClick={() => handleDelete(medicine._id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-12 text-center">
            <Pill size={30} className="mx-auto text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-600">
              No medicines found
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Try another search or add a new medicine.
            </p>
          </div>
        )}
      </div>

      {/* Add / Edit modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeForm();
          }}
        >
          <div className="flex max-h-[96dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-h-[92vh] sm:max-w-3xl sm:rounded-2xl">
            {/* Modal heading */}
            <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-6 sm:py-5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Pill size={21} />
                </div>

                <div className="min-w-0">
                  <h2 className="text-base font-bold text-slate-800 sm:text-lg">
                    {editId ? "Edit Medicine" : "Add New Medicine"}
                  </h2>
                  <p className="mt-0.5 text-[11px] text-slate-400 sm:text-xs">
                    Enter medicine and stock information
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="rounded-xl bg-slate-100 p-2 text-slate-500 transition hover:bg-slate-200"
              >
                <X size={19} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4 sm:p-6"
            >
              {/* Image */}
              <section>
                <div className="mb-3 flex items-center gap-2">
                  <ImagePlus size={17} className="text-emerald-700" />
                  <h3 className="text-sm font-bold text-slate-800">
                    Medicine Image
                  </h3>
                </div>

                <div className="flex flex-col gap-4 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center">
                  <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-50">
                    {formData.image ? (
                      <img
                        src={formData.image}
                        alt="Medicine preview"
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    ) : (
                      <div className="text-center text-slate-300">
                        <Image size={25} className="mx-auto" />
                        <span className="mt-1 block text-[10px]">Preview</span>
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <label className={labelClass}>Image URL</label>
                    <input
                      type="url"
                      name="image"
                      value={formData.image}
                      onChange={handleChange}
                      placeholder="https://example.com/image.jpg"
                      className={inputClass}
                    />
                    <p className="mt-2 text-[11px] text-slate-400">
                      Paste a direct image URL.
                    </p>
                  </div>
                </div>
              </section>

              {/* Basic info */}
              <section>
                <div className="mb-3 flex items-center gap-2">
                  <Building2 size={17} className="text-emerald-700" />
                  <h3 className="text-sm font-bold text-slate-800">
                    Basic Information
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Medicine Name *</label>
                    <input
                      name="name"
                      required
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="e.g. Panadol"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Generic Name</label>
                    <input
                      name="genericName"
                      value={formData.genericName}
                      onChange={handleChange}
                      placeholder="e.g. Paracetamol"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Category *</label>
                    <select
                      name="category"
                      value={formData.category}
                      onChange={handleChange}
                      className={inputClass}
                    >
                      {categories.map((item) => (
                        <option key={item} value={item}>{item}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>Manufacturer / Company</label>
                    <input
                      name="manufacturer"
                      value={formData.manufacturer}
                      onChange={handleChange}
                      placeholder="e.g. GSK"
                      className={inputClass}
                    />
                  </div>
                </div>
              </section>

              {/* Pricing */}
              <section>
                <div className="mb-3 flex items-center gap-2">
                  <Layers size={17} className="text-emerald-700" />
                  <h3 className="text-sm font-bold text-slate-800">
                    Strip & Pricing
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Tablets Per Strip *</label>
                    <input
                      type="number"
                      name="tabletsPerStrip"
                      min="1"
                      step="1"
                      required
                      value={formData.tabletsPerStrip}
                      onChange={handleStripCountChange}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Single Tablet Price (Rs.) *</label>
                    <input
                      type="number"
                      name="tabletPrice"
                      min="0.01"
                      step="0.01"
                      required
                      value={formData.tabletPrice}
                      onChange={handleTabletPriceChange}
                      placeholder="e.g. 10"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Full Strip Price (Rs.) *</label>
                    <input
                      type="number"
                      name="stripPrice"
                      min="0.01"
                      step="0.01"
                      required
                      value={formData.stripPrice}
                      onChange={handleChange}
                      placeholder="e.g. 100"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Purchase Price Per Tablet</label>
                    <input
                      type="number"
                      name="purchasePrice"
                      min="0"
                      step="0.01"
                      value={formData.purchasePrice}
                      onChange={handleChange}
                      placeholder="e.g. 7"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
                    <CheckCircle2 size={15} />
                    Price Calculation
                  </div>

                  <p className="mt-2 text-xs text-emerald-700">
                    {formData.tabletsPerStrip || 0} tablets × Rs. {formData.tabletPrice || 0} = Rs.{" "}
                    {(Number(formData.tabletsPerStrip || 0) * Number(formData.tabletPrice || 0)).toFixed(2)}
                  </p>

                  <p className="mt-1 text-[11px] text-emerald-700/80">
                    You can manually change the full strip price.
                  </p>
                </div>
              </section>

              {/* Stock */}
              <section>
                <div className="mb-3 flex items-center gap-2">
                  <Boxes size={17} className="text-emerald-700" />
                  <h3 className="text-sm font-bold text-slate-800">
                    Stock & Batch Details
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Available Stock (Tablets) *</label>
                    <input
                      type="number"
                      name="stock"
                      min="0"
                      step="1"
                      required
                      value={formData.stock}
                      onChange={handleChange}
                      placeholder="e.g. 50"
                      className={inputClass}
                    />
                    <p className="mt-1 text-[11px] text-slate-400">
                      Enter total individual tablets.
                    </p>
                  </div>

                  <div>
                    <label className={labelClass}>Minimum Stock Alert</label>
                    <input
                      type="number"
                      name="minStock"
                      min="0"
                      step="1"
                      value={formData.minStock}
                      onChange={handleChange}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Batch Number</label>
                    <input
                      name="batchNumber"
                      value={formData.batchNumber}
                      onChange={handleChange}
                      placeholder="Enter batch number"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Expiry Date</label>
                    <input
                      type="date"
                      name="expiryDate"
                      value={formData.expiryDate}
                      onChange={handleChange}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Barcode</label>
                    <input
                      name="barcode"
                      value={formData.barcode}
                      onChange={handleChange}
                      placeholder="Enter barcode"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Medicine Status</label>
                    <select
                      name="status"
                      value={formData.status}
                      onChange={handleChange}
                      className={inputClass}
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>
              </section>

              {/* Description */}
              <section>
                <label className={labelClass}>Description</label>
                <textarea
                  name="description"
                  rows="3"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Additional medicine details..."
                  className={`${inputClass} mt-2 resize-y`}
                />
              </section>

              {/* Form actions */}
              <div className="sticky bottom-0 -mx-4 flex flex-col-reverse gap-2 border-t border-slate-100 bg-white px-4 pb-1 pt-4 sm:-mx-6 sm:flex-row sm:justify-end sm:px-6">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#153b35] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#205448] disabled:opacity-60"
                >
                  <Save size={16} />
                  {saving
                    ? "Please wait..."
                    : editId
                    ? "Update Medicine"
                    : "Save Medicine"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Medicines;
