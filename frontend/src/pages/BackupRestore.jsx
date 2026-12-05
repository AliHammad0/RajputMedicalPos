
import { useMemo, useRef, useState } from "react";
import {
  Database,
  Download,
  Upload,
  ShieldCheck,
  Clock,
  RefreshCw,
  FileJson,
  CheckCircle2,
  AlertTriangle,
  HardDrive,
  LockKeyhole,
  X,
  Search,
  Eye,
  Table2,
  Package,
  ShoppingCart,
  Pill,
  Users,
  Truck,
  CreditCard,
  Bell,
  Settings,
  ChevronDown,
  ChevronUp,
  FileText,
} from "lucide-react";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? "https://rajputmedicalpos-backend.vercel.app/api"
    : "http://localhost:8080/api")
).replace(/\/$/, "");

const COLLECTION_INFO = {
  sales: {
    title: "Sales",
    description: "All pharmacy sales records",
    icon: ShoppingCart,
  },
  purchases: {
    title: "Purchases",
    description: "Medicine purchases and stock adjustments",
    icon: Package,
  },
  medicines: {
    title: "Medicines",
    description: "Medicine details, prices and stock",
    icon: Pill,
  },
  customers: {
    title: "Customers",
    description: "Customer records and outstanding balances",
    icon: Users,
  },
  suppliers: {
    title: "Suppliers",
    description: "Supplier information",
    icon: Truck,
  },
  users: {
    title: "Staff & Admin",
    description: "System user accounts",
    icon: ShieldCheck,
  },
  customerpayments: {
    title: "Customer Payments",
    description: "Customer payment history",
    icon: CreditCard,
  },
  supplierpayments: {
    title: "Supplier Payments",
    description: "Supplier payment history",
    icon: CreditCard,
  },
  notifications: {
    title: "Notifications",
    description: "System notifications",
    icon: Bell,
  },
  settings: {
    title: "Settings",
    description: "Pharmacy system settings",
    icon: Settings,
  },
};

const HIDDEN_FIELDS = [
  "password",
  "passwordhash",
  "token",
  "refreshtoken",
  "__v",
];

const formatLabel = (key) =>
  key
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

const formatValue = (value, key = "") => {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  if (HIDDEN_FIELDS.includes(key.toLowerCase())) {
    return "••••••••";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (Array.isArray(value)) {
    if (!value.length) return "No records";

    return value
      .map((item) =>
        typeof item === "object"
          ? JSON.stringify(item)
          : String(item)
      )
      .join(", ");
  }

  if (typeof value === "object") {
    if (value.$date) {
      return new Date(value.$date).toLocaleString("en-PK");
    }

    if (value._id && Object.keys(value).length === 1) {
      return String(value._id);
    }

    return Object.entries(value)
      .map(([nestedKey, nestedValue]) => {
        if (HIDDEN_FIELDS.includes(nestedKey.toLowerCase())) {
          return `${formatLabel(nestedKey)}: Hidden`;
        }

        return `${formatLabel(nestedKey)}: ${
          typeof nestedValue === "object"
            ? JSON.stringify(nestedValue)
            : String(nestedValue ?? "—")
        }`;
      })
      .join(" | ");
  }

  if (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}T/.test(value)
  ) {
    const date = new Date(value);

    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleString("en-PK", {
        dateStyle: "medium",
        timeStyle: "short",
      });
    }
  }

  return String(value);
};

const getSafeColumns = (records) => {
  const columns = new Set();

  records.forEach((record) => {
    Object.keys(record || {}).forEach((key) => {
      if (!HIDDEN_FIELDS.includes(key.toLowerCase())) {
        columns.add(key);
      }
    });
  });

  return Array.from(columns);
};

function DataTable({ name, records, search }) {
  const [expanded, setExpanded] = useState(true);

  const info = COLLECTION_INFO[name] || {
    title: formatLabel(name),
    description: "Database records",
    icon: Table2,
  };

  const Icon = info.icon;

  const columns = useMemo(
    () => getSafeColumns(records),
    [records]
  );

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return records;

    return records.filter((record) =>
      JSON.stringify(record)
        .toLowerCase()
        .includes(query)
    );
  }, [records, search]);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center justify-between gap-3 p-5 text-left transition hover:bg-slate-50"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
            <Icon size={21} />
          </div>

          <div className="min-w-0">
            <h3 className="font-bold text-slate-900">
              {info.title}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              {info.description}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
            {records.length} Records
          </span>

          {expanded ? (
            <ChevronUp size={19} className="text-slate-500" />
          ) : (
            <ChevronDown size={19} className="text-slate-500" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-slate-100">
          {records.length === 0 ? (
            <div className="p-8 text-center">
              <Database
                size={28}
                className="mx-auto text-slate-300"
              />
              <p className="mt-3 text-sm font-semibold text-slate-600">
                No records found
              </p>
              <p className="mt-1 text-xs text-slate-400">
                This collection is currently empty.
              </p>
            </div>
          ) : filteredRecords.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">
              No matching records found.
            </p>
          ) : (
            <div className="max-h-[520px] overflow-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="sticky top-0 z-10 bg-slate-50">
                  <tr>
                    <th className="whitespace-nowrap px-4 py-3 text-xs font-bold uppercase text-slate-500">
                      #
                    </th>

                    {columns.map((column) => (
                      <th
                        key={column}
                        className="whitespace-nowrap px-4 py-3 text-xs font-bold uppercase text-slate-500"
                      >
                        {formatLabel(column)}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredRecords.map((record, index) => (
                    <tr
                      key={record._id || index}
                      className="transition hover:bg-blue-50/40"
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-400">
                        {index + 1}
                      </td>

                      {columns.map((column) => (
                        <td
                          key={column}
                          className="max-w-[280px] px-4 py-3 text-xs text-slate-700"
                        >
                          <div
                            className="max-h-24 overflow-auto break-words"
                            title={formatValue(record[column], column)}
                          >
                            {formatValue(record[column], column)}
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="border-t border-slate-100 bg-slate-50 px-4 py-3 text-xs text-slate-500">
                Showing {filteredRecords.length} of {records.length} records
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function BackupRestore() {
  const fileInputRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [message, setMessage] = useState(null);
  const [lastBackup, setLastBackup] = useState(null);
  const [database, setDatabase] = useState(null);
  const [search, setSearch] = useState("");

  const token = localStorage.getItem("token");

  const showMessage = (type, text) => {
    setMessage({ type, text });
    window.setTimeout(() => setMessage(null), 5000);
  };

  const fetchBackupData = async () => {
    const response = await fetch(
      `${API_BASE_URL}/backup/export`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      let error = {};

      try {
        error = await response.json();
      } catch {
        // Keep the default error message.
      }

      throw new Error(error.message || "Unable to load database data.");
    }

    return response.json();
  };

  // Load all database collections for table view.
  const handleViewData = async () => {
    try {
      setLoading(true);
      setMessage(null);

      const data = await fetchBackupData();

      if (
        data?.app !== "MediPOS" ||
        !data?.collections
      ) {
        throw new Error("Invalid database response.");
      }

      setDatabase(data);
      showMessage("success", "Database records loaded successfully.");
    } catch (error) {
      showMessage("error", error.message);
    } finally {
      setLoading(false);
    }
  };

  // Download original JSON backup.
  const handleBackup = async () => {
    try {
      setLoading(true);
      setMessage(null);

      const data = await fetchBackupData();

      const blob = new Blob(
        [JSON.stringify(data, null, 2)],
        { type: "application/json" }
      );

      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = `medipos-backup-${new Date()
        .toISOString()
        .replace(/[:.]/g, "-")}.json`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(downloadUrl);

      setDatabase(data);
      setLastBackup(new Date());

      showMessage(
        "success",
        "Backup downloaded and database tables updated."
      );
    } catch (error) {
      showMessage("error", error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".json")) {
      showMessage("error", "Please select a valid JSON backup file.");
      event.target.value = "";
      return;
    }

    setSelectedFile(file);
    setMessage(null);
  };

  // Validate and preview the selected backup.
  const handlePreviewFile = async () => {
    if (!selectedFile) return;

    try {
      const text = await selectedFile.text();
      const data = JSON.parse(text);

      if (
        data?.app !== "MediPOS" ||
        data?.version !== 1 ||
        !data?.collections
      ) {
        throw new Error("Invalid MediPOS backup file.");
      }

      setDatabase(data);

      showMessage(
        "success",
        "Backup file validated. Its records are displayed below."
      );
    } catch (error) {
      showMessage("error", error.message);
    }
  };

  // Restore is intentionally not connected until backend BSON
  // ObjectId and Date preservation has been corrected.
  const handleRestore = async () => {
    if (!selectedFile) return;

    setRestoring(false);
    setShowRestoreModal(false);

    showMessage(
      "error",
      "Restore is temporarily disabled until backend data-type safety is fixed."
    );
  };

  const collections = database?.collections || {};

  const collectionEntries = Object.entries(collections).filter(
    ([, records]) => Array.isArray(records)
  );

  const totalRecords = collectionEntries.reduce(
    (total, [, records]) => total + records.length,
    0
  );

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleString("en-PK", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-7">

        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-blue-600">
              <Database size={17} />
              SYSTEM MANAGEMENT
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Backup & Database Records
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              View, search and download your pharmacy database records.
            </p>
          </div>

          <div className="flex w-fit items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700">
            <ShieldCheck size={18} />
            Admin Protected
          </div>
        </div>

        {/* Notification */}
        {message && (
          <div
            className={`flex items-center gap-3 rounded-xl border p-4 ${
              message.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle2 size={20} />
            ) : (
              <AlertTriangle size={20} />
            )}

            <p className="flex-1 text-sm font-medium">
              {message.text}
            </p>

            <button onClick={() => setMessage(null)}>
              <X size={18} />
            </button>
          </div>
        )}

        {/* Overview */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: "Collections",
              value: collectionEntries.length || "—",
              subtitle: "Database categories",
              icon: Database,
              color: "blue",
            },
            {
              title: "Total Records",
              value: database ? totalRecords : "—",
              subtitle: "All loaded records",
              icon: Table2,
              color: "emerald",
            },
            {
              title: "Last Backup",
              value: lastBackup ? formatDate(lastBackup) : "Not recorded",
              subtitle: "This session only",
              icon: Clock,
              color: "amber",
            },
            {
              title: "Backup Format",
              value: "JSON",
              subtitle: "Complete database export",
              icon: HardDrive,
              color: "purple",
            },
          ].map((card) => {
            const Icon = card.icon;

            const colors = {
              blue: "bg-blue-50 text-blue-600",
              emerald: "bg-emerald-50 text-emerald-600",
              amber: "bg-amber-50 text-amber-600",
              purple: "bg-purple-50 text-purple-600",
            };

            return (
              <div
                key={card.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div className={`rounded-xl p-3 ${colors[card.color]}`}>
                    <Icon size={22} />
                  </div>
                </div>

                <h3 className="mt-5 text-sm font-medium text-slate-500">
                  {card.title}
                </h3>

                <p className="mt-1 break-words text-xl font-bold text-slate-900">
                  {card.value}
                </p>

                <p className="mt-2 text-xs text-slate-400">
                  {card.subtitle}
                </p>
              </div>
            );
          })}
        </div>

        {/* Backup and Restore */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

          {/* View and Download */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                  <Database size={23} />
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    Database Records
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Load records into separate readable tables
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4 p-5 sm:p-6">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-800">
                  Available sections
                </p>

                <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-slate-600">
                  {[
                    "Sales",
                    "Purchases",
                    "Medicines",
                    "Customers",
                    "Suppliers",
                    "Staff & Admin",
                    "Payments",
                    "Notifications",
                    "Settings",
                  ].map((item) => (
                    <div key={item} className="flex items-center gap-2">
                      <CheckCircle2
                        size={15}
                        className="shrink-0 text-emerald-500"
                      />
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={handleViewData}
                disabled={loading || !token}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-5 py-3.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-60"
              >
                {loading ? (
                  <RefreshCw className="animate-spin" size={19} />
                ) : (
                  <Eye size={19} />
                )}
                View Database Tables
              </button>

              <button
                onClick={handleBackup}
                disabled={loading || !token}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
              >
                {loading ? (
                  <RefreshCw className="animate-spin" size={19} />
                ) : (
                  <Download size={19} />
                )}
                Download Full JSON Backup
              </button>

              <p className="text-center text-xs text-slate-400">
                Download a private copy of your complete database.
              </p>
            </div>
          </div>

          {/* Restore / Preview */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
                  <Upload size={23} />
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    Backup File Viewer
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Select an existing JSON backup to inspect its data
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="cursor-pointer rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-7 text-center transition hover:border-blue-400 hover:bg-blue-50"
              >
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white text-blue-600 shadow-sm">
                  <FileJson size={27} />
                </div>

                <h3 className="mt-4 break-all text-sm font-bold text-slate-800">
                  {selectedFile
                    ? selectedFile.name
                    : "Select Backup File"}
                </h3>

                <p className="mt-2 text-xs text-slate-500">
                  Choose a MediPOS JSON backup file
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={handleFileSelect}
                />
              </div>

              {selectedFile && (
                <div className="flex items-center justify-between rounded-lg border border-blue-100 bg-blue-50 p-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <FileJson size={19} className="shrink-0 text-blue-600" />
                    <span className="truncate text-xs font-medium text-blue-800">
                      {selectedFile.name}
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      setSelectedFile(null);
                      fileInputRef.current.value = "";
                    }}
                    className="shrink-0 text-blue-600 hover:text-red-600"
                  >
                    <X size={18} />
                  </button>
                </div>
              )}

              <button
                onClick={handlePreviewFile}
                disabled={!selectedFile}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-5 py-3.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50"
              >
                <Eye size={19} />
                View Backup File Data
              </button>

              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <div className="flex gap-2">
                  <AlertTriangle
                    size={19}
                    className="shrink-0 text-amber-600"
                  />
                  <div>
                    <p className="text-sm font-bold text-amber-900">
                      Restore temporarily disabled
                    </p>
                    <p className="mt-1 text-xs leading-5 text-amber-800">
                      Backend data-type safety must be fixed before
                      restoring records. You can still inspect backup files.
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setShowRestoreModal(true)}
                disabled={!selectedFile || restoring}
                className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-slate-300 px-5 py-3.5 text-sm font-semibold text-slate-600"
              >
                <RefreshCw size={19} />
                Restore Currently Unavailable
              </button>
            </div>
          </div>
        </div>

        {/* Database Tables */}
        <div className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Table2 size={21} className="text-blue-600" />
                <h2 className="text-xl font-bold text-slate-900">
                  Database Information
                </h2>
              </div>

              <p className="mt-1 text-sm text-slate-500">
                Every database category is displayed in its own table.
              </p>
            </div>

            {database && (
              <span className="w-fit rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                {totalRecords} Total Records Loaded
              </span>
            )}
          </div>

          {database && (
            <div className="relative">
              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search across all database tables..."
                className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          )}

          {!database ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                <Database size={30} />
              </div>

              <h3 className="mt-4 font-bold text-slate-800">
                Database tables are not loaded yet
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                Click "View Database Tables" above to load your
                actual pharmacy records into separate tables.
              </p>
            </div>
          ) : collectionEntries.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No database collections were found.
            </div>
          ) : (
            <div className="space-y-4">
              {collectionEntries
                .sort(([a], [b]) => {
                  const order = [
                    "sales",
                    "purchases",
                    "medicines",
                    "customers",
                    "suppliers",
                    "users",
                    "customerpayments",
                    "supplierpayments",
                    "notifications",
                    "settings",
                  ];

                  const indexA = order.indexOf(a.toLowerCase());
                  const indexB = order.indexOf(b.toLowerCase());

                  return (
                    (indexA === -1 ? 999 : indexA) -
                    (indexB === -1 ? 999 : indexB)
                  );
                })
                .map(([name, records]) => (
                  <DataTable
                    key={name}
                    name={name}
                    records={records}
                    search={search}
                  />
                ))}
            </div>
          )}
        </div>

        {/* Security Notice */}
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-start">
          <div className="rounded-xl bg-white p-2 text-amber-600">
            <LockKeyhole size={22} />
          </div>

          <div>
            <h3 className="font-bold text-amber-900">
              Important Security Notice
            </h3>

            <p className="mt-1 text-sm leading-6 text-amber-800">
              Database backups contain sensitive customer information
              and password hashes. Never share backup files publicly.
              Keep downloaded backups in a secure location.
            </p>
          </div>
        </div>

        {/* Restore Notice Modal */}
        {showRestoreModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                <AlertTriangle size={28} />
              </div>

              <h2 className="mt-4 text-center text-xl font-bold text-slate-900">
                Restore Not Available
              </h2>

              <p className="mt-3 text-center text-sm leading-6 text-slate-500">
                Restore is disabled until the backend can safely
                preserve MongoDB ObjectIds and dates. Your existing
                database will not be changed.
              </p>

              <button
                onClick={() => setShowRestoreModal(false)}
                className="mt-6 w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
