
import React, { useState } from "react";
import {
  Tags,
  Plus,
  Search,
  Edit,
  Trash2,
  X,
  Pill,
  Package,
  Activity,
  HeartPulse,
  Syringe,
  Eye,
} from "lucide-react";

const initialCategories = [
  { id: 1, name: "Tablets", description: "All tablet medicines", icon: Pill, medicines: 25 },
  { id: 2, name: "Syrups", description: "Liquid and syrup medicines", icon: Activity, medicines: 12 },
  { id: 3, name: "Vitamins", description: "Vitamins and supplements", icon: HeartPulse, medicines: 18 },
  { id: 4, name: "Injections", description: "Injection medicines", icon: Syringe, medicines: 8 },
  { id: 5, name: "Medical Equipment", description: "Medical tools and equipment", icon: Package, medicines: 15 },
  { id: 6, name: "Eye Care", description: "Eye drops and eye care products", icon: Eye, medicines: 9 },
];

const Categories = () => {
  const [categories, setCategories] = useState(initialCategories);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    name: "",
    description: "",
  });

  const totalMedicines = categories.reduce(
    (sum, category) => sum + category.medicines,
    0
  );

  const filteredCategories = categories.filter((category) =>
    `${category.name} ${category.description}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const openAddModal = () => {
    setEditingId(null);
    setForm({ name: "", description: "" });
    setShowModal(true);
  };

  const openEditModal = (category) => {
    setEditingId(category.id);
    setForm({
      name: category.name,
      description: category.description,
    });
    setShowModal(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const name = form.name.trim();
    const description = form.description.trim();

    if (!name) {
      alert("Please enter category name.");
      return;
    }

    const duplicate = categories.some(
      (category) =>
        category.name.toLowerCase() === name.toLowerCase() &&
        category.id !== editingId
    );

    if (duplicate) {
      alert("This category already exists.");
      return;
    }

    if (editingId) {
      setCategories((previous) =>
        previous.map((category) =>
          category.id === editingId
            ? { ...category, name, description }
            : category
        )
      );
    } else {
      setCategories((previous) => [
        ...previous,
        {
          id: Date.now(),
          name,
          description,
          icon: Tags,
          medicines: 0,
        },
      ]);
    }

    setShowModal(false);
    setForm({ name: "", description: "" });
    setEditingId(null);
  };

  const deleteCategory = (id) => {
    if (
      window.confirm(
        "Are you sure you want to delete this category?"
      )
    ) {
      setCategories((previous) =>
        previous.filter((category) => category.id !== id)
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f7f8] p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#153b35]">
            Categories
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Organize and manage your pharmacy medicine categories.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#153b35] px-5 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-emerald-700"
        >
          <Plus size={19} />
          Add Category
        </button>
      </div>

      {/* Statistics */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Categories</p>
              <h2 className="mt-2 text-2xl font-bold text-gray-800">
                {categories.length}
              </h2>
            </div>
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <Tags size={24} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Medicines in Categories</p>
              <h2 className="mt-2 text-2xl font-bold text-gray-800">
                {totalMedicines}
              </h2>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
              <Package size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* Categories List */}
      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold text-gray-800">
              All Categories
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Manage your medicine groups.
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
              placeholder="Search category..."
              className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredCategories.map((category) => {
            const Icon = category.icon;

            return (
              <div
                key={category.id}
                className="rounded-2xl border border-gray-100 p-5 transition hover:border-emerald-300 hover:shadow-md"
              >
                <div className="mb-5 flex items-start justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <Icon size={24} />
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => openEditModal(category)}
                      className="rounded-lg p-2 text-blue-600 transition hover:bg-blue-50"
                      title="Edit category"
                    >
                      <Edit size={17} />
                    </button>

                    <button
                      onClick={() => deleteCategory(category.id)}
                      className="rounded-lg p-2 text-red-500 transition hover:bg-red-50"
                      title="Delete category"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>

                <h3 className="text-lg font-bold text-gray-800">
                  {category.name}
                </h3>

                <p className="mt-1 min-h-10 text-sm text-gray-500">
                  {category.description || "No description added."}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4">
                  <span className="text-xs font-medium text-gray-500">
                    Total Medicines
                  </span>
                  <span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-bold text-emerald-700">
                    {category.medicines}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {filteredCategories.length === 0 && (
          <div className="py-12 text-center text-sm text-gray-500">
            No categories found.
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 p-5">
              <div>
                <h2 className="text-lg font-bold text-[#153b35]">
                  {editingId ? "Edit Category" : "Add New Category"}
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Enter category details below.
                </p>
              </div>

              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Category Name
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="e.g. Tablets"
                  required
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Description
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Enter category description"
                  rows="3"
                  className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="w-1/2 rounded-xl border border-gray-200 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="w-1/2 rounded-xl bg-[#153b35] py-3 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  {editingId ? "Update Category" : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
 

export default Categories;
