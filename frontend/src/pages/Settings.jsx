import React, { useEffect, useState } from "react";

import {
  Store,
  User,
  Phone,
  Mail,
  MapPin,
  Save,
  Lock,
  Receipt,
  Globe,
  Bell,
  ShieldCheck,
  LoaderCircle,
} from "lucide-react";

const SETTINGS_API = "http://localhost:8080/api/settings";

const defaultNotifications = {
  lowStock: true,
  newSale: true,
  purchase: true,
};

const Settings = () => {
  const [activeTab, setActiveTab] = useState("general");

  const [pharmacy, setPharmacy] = useState(() => {
    const saved = localStorage.getItem("pharmacySettings");

    return saved
      ? JSON.parse(saved)
      : {
          name: "MediPOS Pharmacy",
          owner: "Admin",
          email: "admin@medipos.com",
          phone: "03001234567",
          address: "Main Market, Pakistan",
          currency: "PKR",
          tax: "0",
          invoicePrefix: "INV",
        };
  });

  const [notifications, setNotifications] = useState(
    defaultNotifications
  );

  const [notificationsLoading, setNotificationsLoading] =
    useState(true);

  const [savingNotification, setSavingNotification] = useState("");

  const [password, setPassword] = useState({
    current: "",
    newPassword: "",
    confirm: "",
  });

  // Load Notification Settings
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await fetch(SETTINGS_API);
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Failed to load settings");
        }

        if (result.settings) {
          setNotifications({
            lowStock: result.settings.lowStock,
            newSale: result.settings.newSale,
            purchase: result.settings.purchase,
          });
        }
      } catch (error) {
        console.error("Settings fetch error:", error);
      } finally {
        setNotificationsLoading(false);
      }
    };

    fetchSettings();
  }, []);

  // Pharmacy Input Change
  const handleChange = (e) => {
    setPharmacy({
      ...pharmacy,
      [e.target.name]: e.target.value,
    });
  };

  // Save General and Invoice Settings
  const handleSave = (e) => {
    e.preventDefault();

    localStorage.setItem(
      "pharmacySettings",
      JSON.stringify(pharmacy)
    );

    alert("Settings saved successfully!");
  };

  // Update Notification Settings
  const handleNotificationChange = async (key) => {
    const previousSettings = { ...notifications };

    const updatedSettings = {
      ...notifications,
      [key]: !notifications[key],
    };

    setNotifications(updatedSettings);
    setSavingNotification(key);

    try {
      const response = await fetch(SETTINGS_API, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updatedSettings),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to save notification settings"
        );
      }

      if (result.settings) {
        setNotifications({
          lowStock: result.settings.lowStock,
          newSale: result.settings.newSale,
          purchase: result.settings.purchase,
        });
      }
    } catch (error) {
      console.error("Notification update error:", error);

      setNotifications(previousSettings);

      alert(
        "Notification settings save nahi ho sakin. Backend check karo."
      );
    } finally {
      setSavingNotification("");
    }
  };

  // Password Change
  const handlePasswordChange = (e) => {
    e.preventDefault();

    if (password.newPassword.length < 6) {
      alert("New password must be at least 6 characters.");
      return;
    }

    if (password.newPassword !== password.confirm) {
      alert("New password and confirm password do not match.");
      return;
    }

    alert(
      "Password change UI ready. Connect backend authentication to update your real password."
    );

    setPassword({
      current: "",
      newPassword: "",
      confirm: "",
    });
  };

  const tabs = [
    { id: "general", name: "General", icon: Store },
    { id: "invoice", name: "Invoice", icon: Receipt },
    { id: "notifications", name: "Notifications", icon: Bell },
    { id: "security", name: "Security", icon: ShieldCheck },
  ];

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none transition focus:border-emerald-500";

  const labelClass =
    "mb-2 block text-sm font-semibold text-gray-700";

  return (
    <div className="min-h-screen bg-[#f5f7f8] p-4 font-[Arial] sm:p-6 lg:p-8">

      {/* Header */}
      <div className="mb-7">
        <h1 className="text-2xl font-bold text-[#153b35]">
          Settings
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Manage your pharmacy information and system preferences.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr]">

        {/* Settings Sidebar */}
        <div className="h-fit rounded-2xl border border-gray-100 bg-white p-3 shadow-sm">

          <p className="px-3 py-3 text-xs font-bold uppercase tracking-widest text-gray-400">
            Preferences
          </p>

          <div className="space-y-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;

              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                    activeTab === tab.id
                      ? "bg-[#153b35] text-white"
                      : "text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <Icon size={19} />
                  {tab.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Settings Content */}
        <div className="min-w-0 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">

          {/* General Settings */}
          {activeTab === "general" && (
            <form onSubmit={handleSave}>

              <div className="mb-7 border-b border-gray-100 pb-5">
                <h2 className="text-lg font-bold text-gray-800">
                  Pharmacy Information
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Update your pharmacy details.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                <div>
                  <label className={labelClass}>
                    Pharmacy Name
                  </label>

                  <div className="relative">
                    <Store
                      size={18}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                      name="name"
                      value={pharmacy.name}
                      onChange={handleChange}
                      className={`${inputClass} pl-10`}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>
                    Owner Name
                  </label>

                  <div className="relative">
                    <User
                      size={18}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                      name="owner"
                      value={pharmacy.owner}
                      onChange={handleChange}
                      className={`${inputClass} pl-10`}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>
                    Email Address
                  </label>

                  <div className="relative">
                    <Mail
                      size={18}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                      type="email"
                      name="email"
                      value={pharmacy.email}
                      onChange={handleChange}
                      className={`${inputClass} pl-10`}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>
                    Phone Number
                  </label>

                  <div className="relative">
                    <Phone
                      size={18}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                      name="phone"
                      value={pharmacy.phone}
                      onChange={handleChange}
                      className={`${inputClass} pl-10`}
                      required
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>
                    Pharmacy Address
                  </label>

                  <div className="relative">
                    <MapPin
                      size={18}
                      className="absolute left-3 top-4 text-gray-400"
                    />

                    <textarea
                      name="address"
                      value={pharmacy.address}
                      onChange={handleChange}
                      rows="3"
                      className={`${inputClass} resize-none pl-10`}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>
                    Currency
                  </label>

                  <div className="relative">
                    <Globe
                      size={18}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <select
                      name="currency"
                      value={pharmacy.currency}
                      onChange={handleChange}
                      className={`${inputClass} pl-10`}
                    >
                      <option value="PKR">
                        PKR - Pakistani Rupee
                      </option>

                      <option value="USD">
                        USD - US Dollar
                      </option>

                      <option value="GBP">
                        GBP - British Pound
                      </option>
                    </select>
                  </div>
                </div>

              </div>

              <div className="mt-8 flex justify-end border-t border-gray-100 pt-5">
                <button
                  type="submit"
                  className="flex items-center gap-2 rounded-xl bg-[#153b35] px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
                >
                  <Save size={18} />
                  Save Settings
                </button>
              </div>

            </form>
          )}

          {/* Invoice Settings */}
          {activeTab === "invoice" && (
            <form onSubmit={handleSave}>

              <div className="mb-7 border-b border-gray-100 pb-5">
                <h2 className="text-lg font-bold text-gray-800">
                  Invoice Settings
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Customize your pharmacy invoices.
                </p>
              </div>

              <div className="max-w-md space-y-5">

                <div>
                  <label className={labelClass}>
                    Invoice Prefix
                  </label>

                  <input
                    name="invoicePrefix"
                    value={pharmacy.invoicePrefix}
                    onChange={handleChange}
                    placeholder="INV"
                    className={inputClass}
                  />

                  <p className="mt-2 text-xs text-gray-400">
                    Example: INV-1001
                  </p>
                </div>

                <div>
                  <label className={labelClass}>
                    Tax Percentage (%)
                  </label>

                  <input
                    type="number"
                    min="0"
                    max="100"
                    name="tax"
                    value={pharmacy.tax}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>

                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs font-semibold text-gray-500">
                    Invoice Preview
                  </p>

                  <h3 className="mt-2 font-bold text-[#153b35]">
                    {pharmacy.name || "Pharmacy Name"}
                  </h3>

                  <p className="mt-1 text-sm text-gray-500">
                    {pharmacy.invoicePrefix || "INV"}-1001
                  </p>

                  <p className="mt-1 text-sm text-gray-500">
                    Tax: {pharmacy.tax}%
                  </p>
                </div>

              </div>

              <div className="mt-8 flex justify-end border-t border-gray-100 pt-5">
                <button
                  type="submit"
                  className="flex items-center gap-2 rounded-xl bg-[#153b35] px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <Save size={18} />
                  Save Invoice Settings
                </button>
              </div>

            </form>
          )}

          {/* Notifications */}
          {activeTab === "notifications" && (
            <div>

              <div className="mb-7 border-b border-gray-100 pb-5">
                <h2 className="text-lg font-bold text-gray-800">
                  Notification Settings
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Choose which alerts you want to receive.
                </p>
              </div>

              {notificationsLoading ? (
                <div className="flex items-center justify-center gap-2 py-12 text-sm text-gray-500">
                  <LoaderCircle
                    size={20}
                    className="animate-spin text-emerald-600"
                  />
                  Loading notification settings...
                </div>
              ) : (
                <div className="space-y-5">

                  {[
                    {
                      key: "lowStock",
                      title: "Low Stock Alerts",
                      description:
                        "Get notified when medicine stock is low.",
                    },
                    {
                      key: "newSale",
                      title: "New Sale Notifications",
                      description:
                        "Receive notifications for new sales.",
                    },
                    {
                      key: "purchase",
                      title: "Purchase Notifications",
                      description:
                        "Get alerts when a purchase is recorded.",
                    },
                  ].map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-4 border-b border-gray-100 pb-5"
                    >

                      <div>
                        <h3 className="text-sm font-semibold text-gray-800">
                          {item.title}
                        </h3>

                        <p className="mt-1 text-xs text-gray-500">
                          {item.description}
                        </p>

                        {savingNotification === item.key && (
                          <p className="mt-1 text-xs text-emerald-600">
                            Saving...
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={savingNotification !== ""}
                        onClick={() =>
                          handleNotificationChange(item.key)
                        }
                        className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:cursor-not-allowed disabled:opacity-60 ${
                          notifications[item.key]
                            ? "bg-emerald-600"
                            : "bg-gray-300"
                        }`}
                      >
                        <span
                          className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
                            notifications[item.key]
                              ? "left-6"
                              : "left-1"
                          }`}
                        />
                      </button>

                    </div>
                  ))}

                </div>
              )}

              <p className="mt-6 text-xs text-gray-400">
                Notification preferences are saved automatically.
              </p>

            </div>
          )}

          {/* Security */}
          {activeTab === "security" && (
            <form onSubmit={handlePasswordChange}>

              <div className="mb-7 border-b border-gray-100 pb-5">
                <h2 className="text-lg font-bold text-gray-800">
                  Security Settings
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Manage your account password.
                </p>
              </div>

              <div className="max-w-md space-y-5">

                <div>
                  <label className={labelClass}>
                    Current Password
                  </label>

                  <div className="relative">
                    <Lock
                      size={18}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                      type="password"
                      value={password.current}
                      onChange={(e) =>
                        setPassword({
                          ...password,
                          current: e.target.value,
                        })
                      }
                      placeholder="Enter current password"
                      required
                      className={`${inputClass} pl-10`}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>
                    New Password
                  </label>

                  <input
                    type="password"
                    value={password.newPassword}
                    onChange={(e) =>
                      setPassword({
                        ...password,
                        newPassword: e.target.value,
                      })
                    }
                    placeholder="Enter new password"
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Confirm New Password
                  </label>

                  <input
                    type="password"
                    value={password.confirm}
                    onChange={(e) =>
                      setPassword({
                        ...password,
                        confirm: e.target.value,
                      })
                    }
                    placeholder="Confirm new password"
                    required
                    className={inputClass}
                  />
                </div>

              </div>

              <div className="mt-8 flex justify-end border-t border-gray-100 pt-5">
                <button
                  type="submit"
                  className="flex items-center gap-2 rounded-xl bg-[#153b35] px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <Lock size={18} />
                  Change Password
                </button>
              </div>

            </form>
          )}

        </div>
      </div>
    </div>
  );
};

export default Settings;