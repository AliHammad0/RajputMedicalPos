
import { useRef, useState } from "react";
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
  CalendarDays,
  LockKeyhole,
  X,
} from "lucide-react";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? "https://rajputmedicalpos-backend.vercel.app/api"
    : "http://localhost:8080/api")
).replace(/\/$/, "");

export default function BackupRestore() {
  const fileInputRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [message, setMessage] = useState(null);
  const [lastBackup, setLastBackup] = useState(null);

  const token = localStorage.getItem("token");

  const showMessage = (type, text) => {
    setMessage({ type, text });
    window.setTimeout(() => setMessage(null), 5000);
  };

  // Download latest database backup
  const handleBackup = async () => {
    try {
      setLoading(true);
      setMessage(null);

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
        const error = await response.json();
        throw new Error(error.message || "Backup failed");
      }

      const blob = await response.blob();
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

      setLastBackup(new Date());
      showMessage("success", "Database backup downloaded successfully!");
    } catch (error) {
      showMessage("error", error.message);
    } finally {
      setLoading(false);
    }
  };

  // Select backup file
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

  // Restore database
  const handleRestore = async () => {
    if (!selectedFile) return;

    try {
      setRestoring(true);
      setShowRestoreModal(false);

      const fileText = await selectedFile.text();
      const backupData = JSON.parse(fileText);

      if (
        backupData?.app !== "MediPOS" ||
        backupData?.version !== 1 ||
        !backupData?.collections
      ) {
        throw new Error("Invalid MediPOS backup file.");
      }

      const response = await fetch(
        `${API_BASE_URL}/backup/restore`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(backupData),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Restore failed");
      }

      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      showMessage(
        "success",
        result.message || "Database restored successfully!"
      );
    } catch (error) {
      showMessage("error", error.message);
    } finally {
      setRestoring(false);
    }
  };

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
              Backup & Restore
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Manage your pharmacy database backups and restore your data.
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

        {/* Overview Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                <Database size={23} />
              </div>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                Database
              </span>
            </div>

            <h3 className="mt-5 text-sm font-medium text-slate-500">
              Backup System
            </h3>

            <p className="mt-1 text-xl font-bold text-slate-900">
              Available
            </p>

            <p className="mt-2 text-xs text-slate-400">
              Manual database export is available
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                <Clock size={23} />
              </div>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                Current Session
              </span>
            </div>

            <h3 className="mt-5 text-sm font-medium text-slate-500">
              Last Backup
            </h3>

            <p className="mt-1 text-lg font-bold text-slate-900">
              {lastBackup ? formatDate(lastBackup) : "Not recorded"}
            </p>

            <p className="mt-2 text-xs text-slate-400">
              Time of last successful download
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between">
              <div className="rounded-xl bg-purple-50 p-3 text-purple-600">
                <HardDrive size={23} />
              </div>
              <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">
                JSON
              </span>
            </div>

            <h3 className="mt-5 text-sm font-medium text-slate-500">
              Backup Format
            </h3>

            <p className="mt-1 text-xl font-bold text-slate-900">
              JSON File
            </p>

            <p className="mt-2 text-xs text-slate-400">
              Complete database collection export
            </p>
          </div>

        </div>

        {/* Backup and Restore */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

          {/* Backup Card */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                  <Download size={23} />
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    Create Database Backup
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Download your latest database records
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-800">
                  Your backup includes:
                </p>

                <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-slate-600">
                  {[
                    "Medicines",
                    "Sales",
                    "Purchases",
                    "Customers",
                    "Suppliers",
                    "Staff & Admin",
                    "Notifications",
                    "Settings",
                  ].map((item) => (
                    <div key={item} className="flex items-center gap-2">
                      <CheckCircle2
                        size={15}
                        className="text-emerald-500"
                      />
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={handleBackup}
                disabled={loading || !token}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <RefreshCw className="animate-spin" size={19} />
                    Creating Backup...
                  </>
                ) : (
                  <>
                    <Download size={19} />
                    Download Full Backup
                  </>
                )}
              </button>

              <p className="text-center text-xs text-slate-400">
                Keep your downloaded backup file in a secure location.
              </p>
            </div>
          </div>

          {/* Restore Card */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
                  <Upload size={23} />
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    Restore Database
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Restore your database from a backup file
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

                <h3 className="mt-4 text-sm font-bold text-slate-800">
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
                  <div className="flex items-center gap-2 overflow-hidden">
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
                    className="text-blue-600 hover:text-red-600"
                  >
                    <X size={18} />
                  </button>
                </div>
              )}

              <button
                onClick={() => setShowRestoreModal(true)}
                disabled={!selectedFile || restoring || !token}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {restoring ? (
                  <>
                    <RefreshCw className="animate-spin" size={19} />
                    Restoring Database...
                  </>
                ) : (
                  <>
                    <RefreshCw size={19} />
                    Restore Database
                  </>
                )}
              </button>

              <p className="text-center text-xs text-slate-400">
                Restoring replaces records in matching collections.
              </p>
            </div>
          </div>

        </div>

        {/* Security Warning */}
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-start">
          <div className="rounded-xl bg-white p-2 text-amber-600">
            <LockKeyhole size={22} />
          </div>

          <div>
            <h3 className="font-bold text-amber-900">
              Important Security Notice
            </h3>

            <p className="mt-1 text-sm leading-6 text-amber-800">
              Database backups may contain customer information and
              password hashes. Keep backup files private. Restoring a
              backup can replace existing database records.
            </p>
          </div>
        </div>

        {/* Restore Confirmation Modal */}
        {showRestoreModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
                <AlertTriangle size={28} />
              </div>

              <h2 className="mt-4 text-center text-xl font-bold text-slate-900">
                Confirm Database Restore
              </h2>

              <p className="mt-3 text-center text-sm leading-6 text-slate-500">
                Are you sure you want to restore this backup? Existing
                records in matching collections may be replaced.
              </p>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setShowRestoreModal(false)}
                  className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  onClick={handleRestore}
                  className="flex-1 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white hover:bg-red-700"
                >
                  Yes, Restore
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
