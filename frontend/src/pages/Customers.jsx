
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Users,
  Plus,
  Search,
  Edit,
  Trash2,
  X,
  Phone,
  RefreshCw,
  AlertCircle,
  UserPlus,
  ShoppingBag,
  BookOpen,
  Wallet,
  CheckCircle,
} from "lucide-react";

const API_URL = "https://rajputmedicalpos-backend.vercel.app/api/customers";

const emptyForm = {
  name: "",
  phone: "",
};

// Normalize phone number
const normalizePhone = (phone = "") =>
  String(phone).replace(/\D/g, "");

// Pakistan mobile number validation
const isValidPhone = (phone) =>
  /^03\d{9}$/.test(normalizePhone(phone));

// Extract readable API errors
const getErrorMessage = (result, status) => {
  const message = result?.message || result?.error || "";

  if (
    status === 11000 ||
    result?.code === 11000 ||
    /duplicate key|E11000|phone.*already|already.*phone/i.test(message)
  ) {
    return "This phone number is already registered!";
  }

  return message || "Something went wrong. Please try again.";
};

function Customers() {
  const navigate = useNavigate();

  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [phoneError, setPhoneError] = useState("");

  // Fetch Customers
  const fetchCustomers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to load customers"
        );
      }

      setCustomers(
        result.data || result.customers || []
      );
    } catch (err) {
      setError(
        err.message || "Unable to connect to server"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  // Search Customers
  const filteredCustomers = useMemo(() => {
    const query = search.toLowerCase().trim();

    return customers.filter(
      (customer) =>
        customer.name?.toLowerCase().includes(query) ||
        customer.phone?.toLowerCase().includes(query)
    );
  }, [customers, search]);

  // Statistics
  const totalPurchases = customers.reduce(
    (total, customer) =>
      total + Number(customer.purchases || 0),
    0
  );

  const totalOutstanding = customers.reduce(
    (total, customer) =>
      total + Number(customer.outstandingBalance || 0),
    0
  );

  // Open Add Form
  const openAddForm = () => {
    setEditId(null);
    setFormData(emptyForm);
    setError("");
    setPhoneError("");
    setSuccess("");
    setShowForm(true);
  };

  // Edit Customer
  const handleEdit = (customer) => {
    setEditId(customer._id);

    setFormData({
      name: customer.name || "",
      phone: customer.phone || "",
    });

    setError("");
    setPhoneError("");
    setSuccess("");
    setShowForm(true);
  };

  // Check Duplicate Phone
  const checkDuplicatePhone = (phone) => {
    const normalized = normalizePhone(phone);

    return customers.find(
      (customer) =>
        normalizePhone(customer.phone) === normalized &&
        customer._id !== editId
    );
  };

  // Phone Input Handler
  const handlePhoneChange = (value) => {
    setFormData((prev) => ({
      ...prev,
      phone: value,
    }));

    setPhoneError("");
    setError("");

    const normalized = normalizePhone(value);

    if (!normalized) return;

    if (!/^03\d{9}$/.test(normalized)) {
      if (normalized.length >= 11) {
        setPhoneError(
          "Enter a valid Pakistani mobile number (03XXXXXXXXX)."
        );
      }
      return;
    }

    const duplicate = checkDuplicatePhone(value);

    if (duplicate) {
      setPhoneError(
        "This phone number is already registered!"
      );
    }
  };

  // Add / Update Customer
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setPhoneError("");

      const cleanName = formData.name.trim();
      const cleanPhone = normalizePhone(formData.phone);

      if (!cleanName) {
        setError("Customer name is required.");
        return;
      }

      if (!isValidPhone(cleanPhone)) {
        setPhoneError(
          "Please enter a valid Pakistani mobile number (03XXXXXXXXX)."
        );
        return;
      }

      // Frontend duplicate check
      const duplicate = checkDuplicatePhone(cleanPhone);

      if (duplicate) {
        setPhoneError(
          "This phone number is already registered!"
        );
        return;
      }

      const url = editId
        ? `${API_URL}/${editId}`
        : API_URL;

      const response = await fetch(url, {
        method: editId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: cleanName,
          phone: cleanPhone,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        const message = getErrorMessage(result, response.status);

        if (/phone|duplicate|already registered/i.test(message)) {
          setPhoneError(message);
        } else {
          setError(message);
        }

        return;
      }

      setShowForm(false);
      setFormData(emptyForm);
      setEditId(null);
      setPhoneError("");

      setSuccess(
        editId
          ? "Customer updated successfully!"
          : "Customer added successfully!"
      );

      await fetchCustomers();
    } catch (err) {
      setError(
        err.message || "Something went wrong"
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete Customer
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this customer?"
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
        throw new Error(
          result.message || "Customer delete nahi hua"
        );
      }

      setCustomers((prev) =>
        prev.filter((customer) => customer._id !== id)
      );

      setSuccess("Customer deleted successfully!");
    } catch (err) {
      setError(
        err.message || "Unable to delete customer"
      );
    } finally {
      setDeletingId(null);
    }
  };

  // Open Customer Khata
  const openKhata = (customer) => {
    navigate(`/customer-ledger/${customer._id}`);
  };

  // Close Modal
  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setError("");
    setPhoneError("");
  };

  // Currency Format
  const formatCurrency = (amount) =>
    `Rs. ${Number(amount || 0).toLocaleString("en-PK", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })}`;

  return (
    <div className="space-y-6 font-[Arial]">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e7f2ed] text-[#176b55]">
            <Users size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Customers
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage customers and their credit accounts.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={fetchCustomers}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            onClick={openAddForm}
            className="flex items-center gap-2 rounded-xl bg-[#153b35] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#205448]"
          >
            <Plus size={18} />
            Add Customer
          </button>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center justify-between rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <div className="flex items-center gap-2">
            <CheckCircle size={18} />
            {success}
          </div>

          <button onClick={() => setSuccess("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Total Customers
              </p>

              <h2 className="mt-3 text-3xl font-bold text-gray-800">
                {customers.length}
              </h2>

              <p className="mt-1 text-xs text-gray-400">
                Registered customers
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <UserPlus size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Total Purchases
              </p>

              <h2 className="mt-3 text-3xl font-bold text-gray-800">
                {totalPurchases.toLocaleString()}
              </h2>

              <p className="mt-1 text-xs text-gray-400">
                Recorded purchase count
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <ShoppingBag size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">
                Total Udhaar
              </p>

              <h2 className="mt-3 text-3xl font-bold text-red-600">
                {formatCurrency(totalOutstanding)}
              </h2>

              <p className="mt-1 text-xs text-gray-400">
                Remaining customer balances
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <Wallet size={23} />
            </div>
          </div>
        </div>

      </div>

      {/* Search */}
      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="relative">
          <Search
            size={19}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name or phone..."
            className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[#176b55] focus:bg-white"
          />
        </div>
      </div>

      {/* Customers Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-5">
          <div>
            <h3 className="font-bold text-gray-800">
              All Customers
            </h3>

            <p className="mt-1 text-xs text-gray-500">
              {filteredCustomers.length} customers found
            </p>
          </div>

          <span className="rounded-full bg-[#eaf4ef] px-3 py-1.5 text-xs font-semibold text-[#176b55]">
            Live Database
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left">
            <thead>
              <tr className="bg-gray-50 text-xs uppercase text-gray-500">
                <th className="p-4">Customer</th>
                <th className="p-4">Phone</th>
                <th className="p-4">Purchases</th>
                <th className="p-4">Udhaar</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="py-14 text-center">
                    <RefreshCw
                      className="mx-auto animate-spin text-[#176b55]"
                      size={25}
                    />

                    <p className="mt-3 text-sm text-gray-500">
                      Loading customers...
                    </p>
                  </td>
                </tr>
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-14 text-center">
                    <Users
                      size={35}
                      className="mx-auto text-gray-300"
                    />

                    <p className="mt-3 font-semibold text-gray-600">
                      No customers found
                    </p>

                    <p className="mt-1 text-sm text-gray-400">
                      Add a new customer or change your search.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr
                    key={customer._id}
                    className="border-b border-gray-100 text-sm transition hover:bg-gray-50"
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 font-bold text-emerald-700">
                          {customer.name?.charAt(0).toUpperCase()}
                        </div>

                        <span className="font-semibold text-gray-800">
                          {customer.name}
                        </span>
                      </div>
                    </td>

                    <td className="p-4 text-gray-600">
                      <div className="flex items-center gap-2">
                        <Phone size={15} className="text-gray-400" />
                        {customer.phone || "—"}
                      </div>
                    </td>

                    <td className="p-4">
                      <span className="rounded-lg bg-blue-50 px-3 py-1.5 font-semibold text-blue-700">
                        {customer.purchases || 0}
                      </span>
                    </td>

                    <td className="p-4">
                      <div className="font-semibold text-red-600">
                        {formatCurrency(customer.outstandingBalance)}
                      </div>

                      <span className="text-xs text-gray-400">
                        Remaining
                      </span>
                    </td>

                    <td className="p-4">
                      <div className="flex items-center gap-2">

                        <button
                          onClick={() => openKhata(customer)}
                          className="flex items-center gap-2 rounded-lg bg-[#eaf4ef] px-3 py-2 text-xs font-bold text-[#176b55] transition hover:bg-[#d7eae0]"
                          title="View Customer Khata"
                        >
                          <BookOpen size={15} />
                          Khata
                        </button>

                        <button
                          onClick={() => handleEdit(customer)}
                          className="rounded-lg bg-blue-50 p-2 text-blue-600 transition hover:bg-blue-100"
                          title="Edit Customer"
                        >
                          <Edit size={16} />
                        </button>

                        <button
                          onClick={() => handleDelete(customer._id)}
                          disabled={deletingId === customer._id}
                          className="rounded-lg bg-red-50 p-2 text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                          title="Delete Customer"
                        >
                          {deletingId === customer._id ? (
                            <RefreshCw
                              size={16}
                              className="animate-spin"
                            />
                          ) : (
                            <Trash2 size={16} />
                          )}
                        </button>

                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={closeForm}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-gray-100 p-6">
              <div>
                <h2 className="text-xl font-bold text-gray-800">
                  {editId ? "Edit Customer" : "Add New Customer"}
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  Enter customer name and unique phone number.
                </p>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={closeForm}
                className="rounded-xl bg-gray-100 p-2 text-gray-600 transition hover:bg-gray-200"
              >
                <X size={19} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-5 p-6">

              {error && (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                  <AlertCircle size={17} />
                  {error}
                </div>
              )}

              {/* Customer Name */}
              <div>
                <label className="text-sm font-semibold text-gray-700">
                  Customer Name *
                </label>

                <input
                  required
                  maxLength={100}
                  value={formData.name}
                  onChange={(e) => {
                    setFormData((prev) => ({
                      ...prev,
                      name: e.target.value,
                    }));
                    setError("");
                  }}
                  placeholder="Enter customer name"
                  className="mt-2 w-full rounded-xl border border-gray-200 p-3 text-sm outline-none transition focus:border-[#176b55]"
                />
              </div>

              {/* Phone Number */}
              <div>
                <label className="text-sm font-semibold text-gray-700">
                  Phone Number *
                </label>

                <div className="relative mt-2">
                  <Phone
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    required
                    type="tel"
                    inputMode="numeric"
                    maxLength={20}
                    value={formData.phone}
                    onChange={(e) =>
                      handlePhoneChange(e.target.value)
                    }
                    placeholder="03XXXXXXXXX"
                    className={`w-full rounded-xl border bg-white py-3 pl-11 pr-4 text-sm outline-none transition ${
                      phoneError
                        ? "border-red-400 focus:border-red-500"
                        : "border-gray-200 focus:border-[#176b55]"
                    }`}
                  />
                </div>

                {phoneError ? (
                  <p className="mt-2 flex items-center gap-2 text-xs font-medium text-red-600">
                    <AlertCircle size={14} />
                    {phoneError}
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-gray-400">
                    Enter a unique Pakistani mobile number (03XXXXXXXXX).
                  </p>
                )}
              </div>

              {/* Buttons */}
              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row">
                <button
                  type="button"
                  disabled={saving}
                  onClick={closeForm}
                  className="flex-1 rounded-xl border border-gray-200 py-3 font-semibold text-gray-600 transition hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || !!phoneError}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#153b35] py-3 font-semibold text-white transition hover:bg-[#205448] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving && (
                    <RefreshCw
                      size={17}
                      className="animate-spin"
                    />
                  )}

                  {saving
                    ? "Saving..."
                    : editId
                    ? "Update Customer"
                    : "Save Customer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default Customers;
