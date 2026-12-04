
import { useEffect, useMemo, useState } from "react";
import {
  Truck,
  Plus,
  Search,
  Edit,
  Trash2,
  X,
  Package,
  RefreshCw,
} from "lucide-react";

const API_URL = "https://rajputmedicalpos-backend.vercel.app/api/suppliers";

const emptyForm = {
  name: "",
  contact: "",
  phone: "",
  email: "",
  address: "",
  products: "",
};

function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");

  // GET ALL SUPPLIERS
  const fetchSuppliers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to load suppliers");
      }

      setSuppliers(result.data || []);
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  // SEARCH
  const filteredSuppliers = useMemo(() => {
    const value = search.toLowerCase().trim();

    return suppliers.filter(
      (supplier) =>
        supplier.name?.toLowerCase().includes(value) ||
        supplier.phone?.toLowerCase().includes(value) ||
        supplier.contact?.toLowerCase().includes(value) ||
        supplier.email?.toLowerCase().includes(value)
    );
  }, [suppliers, search]);

  // OPEN ADD FORM
  const openAddForm = () => {
    setEditId(null);
    setFormData(emptyForm);
    setError("");
    setShowForm(true);
  };

  // ADD / UPDATE SUPPLIER
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      const supplierData = {
        ...formData,
        name: formData.name.trim(),
        contact: formData.contact.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        address: formData.address.trim(),
        products: Number(formData.products) || 0,
      };

      const url = editId
        ? `${API_URL}/${editId}`
        : API_URL;

      const response = await fetch(url, {
        method: editId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(supplierData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to save supplier");
      }

      await fetchSuppliers();

      setShowForm(false);
      setEditId(null);
      setFormData(emptyForm);
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  // EDIT SUPPLIER
  const handleEdit = (supplier) => {
    setEditId(supplier._id);

    setFormData({
      name: supplier.name || "",
      contact: supplier.contact || "",
      phone: supplier.phone || "",
      email: supplier.email || "",
      address: supplier.address || "",
      products: String(supplier.products ?? 0),
    });

    setError("");
    setShowForm(true);
  };

  // DELETE SUPPLIER
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this supplier?")) {
      return;
    }

    try {
      setDeletingId(id);
      setError("");

      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to delete supplier");
      }

      setSuppliers((prev) =>
        prev.filter((supplier) => supplier._id !== id)
      );
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setDeletingId(null);
    }
  };

  // STATISTICS
  const totalProducts = suppliers.reduce(
    (total, supplier) => total + (Number(supplier.products) || 0),
    0
  );

  return (
    <div className="space-y-6 font-[Arial]">

      {/* HEADER */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Suppliers
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage your medicine suppliers and their details.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={fetchSuppliers}
            disabled={loading}
            className="border border-gray-200 text-gray-600 px-3 py-3 rounded-xl hover:bg-gray-50"
            title="Refresh"
          >
            <RefreshCw
              size={18}
              className={loading ? "animate-spin" : ""}
            />
          </button>

          <button
            onClick={openAddForm}
            className="bg-[#153b35] hover:bg-[#205448] text-white px-5 py-3 rounded-xl flex items-center gap-2 text-sm font-semibold transition"
          >
            <Plus size={18} />
            Add Supplier
          </button>
        </div>
      </div>

      {/* ERROR */}
      {error && (
        <div className="flex items-center justify-between gap-3 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
          <span>{error}</span>
          <button
            onClick={() => setError("")}
            className="shrink-0"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* STATISTICS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="bg-white border border-gray-100 rounded-2xl p-5">
          <div className="flex justify-between">
            <p className="text-sm text-gray-500">Total Suppliers</p>
            <Truck className="text-emerald-600" />
          </div>

          <h2 className="text-2xl font-bold mt-3">
            {suppliers.length}
          </h2>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-5">
          <div className="flex justify-between">
            <p className="text-sm text-gray-500">
              Total Products Supplied
            </p>
            <Package className="text-blue-600" />
          </div>

          <h2 className="text-2xl font-bold mt-3">
            {totalProducts}
          </h2>
        </div>
      </div>

      {/* SEARCH */}
      <div className="bg-white border border-gray-100 rounded-2xl p-5">
        <div className="relative">
          <Search
            size={19}
            className="absolute left-3 top-3 text-gray-400"
          />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search supplier by name, phone or contact..."
            className="w-full border border-gray-200 rounded-xl pl-10 pr-4 py-3 text-sm outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* SUPPLIERS TABLE */}
      <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-gray-100">
          <h3 className="font-bold text-gray-800">
            All Suppliers
          </h3>

          <p className="text-xs text-gray-500 mt-1">
            {filteredSuppliers.length} suppliers found
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead>
              <tr className="bg-gray-50 text-xs text-gray-500 uppercase">
                <th className="p-4">Supplier</th>
                <th className="p-4">Contact Person</th>
                <th className="p-4">Phone</th>
                <th className="p-4">Email</th>
                <th className="p-4">Products</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center py-12 text-gray-400">
                    Loading suppliers...
                  </td>
                </tr>
              ) : filteredSuppliers.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-12 text-gray-400">
                    No suppliers found.
                  </td>
                </tr>
              ) : (
                filteredSuppliers.map((supplier) => (
                  <tr
                    key={supplier._id}
                    className="border-b border-gray-100 hover:bg-gray-50 text-sm"
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                          <Truck size={19} />
                        </div>

                        <div>
                          <p className="font-semibold text-gray-800">
                            {supplier.name}
                          </p>
                          <p className="text-xs text-gray-400">
                            {supplier.address || "No address"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="p-4 text-gray-600">
                      {supplier.contact}
                    </td>

                    <td className="p-4 text-gray-600">
                      {supplier.phone}
                    </td>

                    <td className="p-4 text-gray-600">
                      {supplier.email || "—"}
                    </td>

                    <td className="p-4 font-semibold">
                      {supplier.products ?? 0}
                    </td>

                    <td className="p-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(supplier)}
                          className="p-2 text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100"
                          title="Edit"
                        >
                          <Edit size={16} />
                        </button>

                        <button
                          onClick={() => handleDelete(supplier._id)}
                          disabled={deletingId === supplier._id}
                          className="p-2 text-red-600 bg-red-50 rounded-lg hover:bg-red-100 disabled:opacity-50"
                          title="Delete"
                        >
                          {deletingId === supplier._id ? (
                            <RefreshCw size={16} className="animate-spin" />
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

      {/* ADD / EDIT MODAL */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto font-[Arial]">
            <div className="flex justify-between items-center p-6 border-b">
              <div>
                <h2 className="text-xl font-bold text-gray-800">
                  {editId ? "Edit Supplier" : "Add New Supplier"}
                </h2>

                <p className="text-xs text-gray-500 mt-1">
                  Enter supplier information below.
                </p>
              </div>

              <button
                onClick={() => {
                  setShowForm(false);
                  setError("");
                }}
                className="p-2 bg-gray-100 rounded-lg hover:bg-gray-200"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="text-sm font-semibold text-gray-700">
                  Company Name
                </label>

                <input
                  required
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="Enter company name"
                  className="w-full mt-2 border rounded-xl p-3 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700">
                  Contact Person
                </label>

                <input
                  required
                  value={formData.contact}
                  onChange={(e) =>
                    setFormData({ ...formData, contact: e.target.value })
                  }
                  placeholder="Contact person name"
                  className="w-full mt-2 border rounded-xl p-3 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700">
                  Phone Number
                </label>

                <input
                  required
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  placeholder="03XXXXXXXXX"
                  className="w-full mt-2 border rounded-xl p-3 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700">
                  Email Address
                </label>

                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  placeholder="company@email.com"
                  className="w-full mt-2 border rounded-xl p-3 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700">
                  Address
                </label>

                <input
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                  placeholder="Company address"
                  className="w-full mt-2 border rounded-xl p-3 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-gray-700">
                  Products Supplied
                </label>

                <input
                  type="number"
                  min="0"
                  value={formData.products}
                  onChange={(e) =>
                    setFormData({ ...formData, products: e.target.value })
                  }
                  placeholder="0"
                  className="w-full mt-2 border rounded-xl p-3 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full bg-[#153b35] hover:bg-[#205448] disabled:opacity-60 text-white py-3.5 rounded-xl font-semibold"
              >
                {saving
                  ? "Please wait..."
                  : editId
                  ? "Update Supplier"
                  : "Save Supplier"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Suppliers;
