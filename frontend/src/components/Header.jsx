
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";

import {
  Bell,
  Search,
  Menu,
  CalendarDays,
  ChevronDown,
  CheckCheck,
  Trash2,
  X,
  Package,
  ShoppingCart,
  AlertTriangle,
  Clock,
  RefreshCw,
  Check,
  CircleAlert,
  UserRound,
  BriefcaseBusiness,
} from "lucide-react";

import logo from "../assets/Doctor.jpeg";

// ============================================
// API CONFIGURATION
// ============================================

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? "https://rajputmedicalpos-backend.vercel.app"
    : "http://localhost:8080")
).replace(/\/+$/, "");

const NOTIFICATIONS_API = `${API_BASE_URL}/api/notifications`;

// ============================================
// HEADER COMPONENT
// ============================================

function Header({ setIsOpen }) {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [showNotifications, setShowNotifications] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [filter, setFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const notificationRef = useRef(null);
  const panelRef = useRef(null);

  // ============================================
  // USER INFORMATION
  // ============================================

  const getUser = () => {
    try {
      const user = JSON.parse(
        localStorage.getItem("user") || "{}"
      );

      return {
        name:
          user.name ||
          localStorage.getItem("name") ||
          "User",

        role: user.role || "staff",
      };
    } catch {
      return {
        name: localStorage.getItem("name") || "User",
        role: "staff",
      };
    }
  };

  const currentUser = getUser();

  const isAdmin = currentUser.role === "admin";
  const isStaff = currentUser.role === "staff";

  // ============================================
  // STAFF MODE / POS NAVIGATION
  // ============================================

  const handleStaffMode = () => {
    setShowNotifications(false);
    setIsOpen?.(false);

    navigate("/sales");
  };

  // ============================================
  // AUTH HEADERS
  // ============================================

  const getHeaders = () => {
    const token = localStorage.getItem("token");

    return {
      "Content-Type": "application/json",
      ...(token
        ? { Authorization: `Bearer ${token}` }
        : {}),
    };
  };

  // ============================================
  // FETCH NOTIFICATIONS
  // ============================================

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(NOTIFICATIONS_API, {
        method: "GET",
        headers: getHeaders(),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load notifications."
        );
      }

      const data = Array.isArray(result.data)
        ? result.data
        : [];

      setNotifications(data);

      setUnreadCount(
        result.unreadCount ??
          data.filter((item) => !item.isRead).length
      );
    } catch (err) {
      console.error("Notification fetch error:", err);

      setError(
        err.message ||
          "Unable to connect to notification service."
      );
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // INITIAL LOAD + AUTO REFRESH
  // ============================================

  useEffect(() => {
    fetchNotifications();

    const interval = setInterval(
      fetchNotifications,
      30000
    );

    return () => clearInterval(interval);
  }, []);

  // ============================================
  // OUTSIDE CLICK + ESCAPE
  // ============================================

  useEffect(() => {
    const handleOutsideClick = (event) => {
      const clickedInsideBell =
        notificationRef.current?.contains(event.target);

      const clickedInsidePanel =
        panelRef.current?.contains(event.target);

      if (
        !clickedInsideBell &&
        !clickedInsidePanel
      ) {
        setShowNotifications(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setShowNotifications(false);
      }
    };

    document.addEventListener(
      "mousedown",
      handleOutsideClick
    );

    document.addEventListener(
      "touchstart",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );

      document.removeEventListener(
        "touchstart",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, []);

  // ============================================
  // MARK SINGLE NOTIFICATION AS READ
  // ============================================

  const markAsRead = async (id) => {
    try {
      const response = await fetch(
        `${NOTIFICATIONS_API}/${id}/read`,
        {
          method: "PATCH",
          headers: getHeaders(),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to mark as read."
        );
      }

      await fetchNotifications();
    } catch (err) {
      console.error(
        "Mark notification read error:",
        err
      );

      setError(err.message);
    }
  };

  // ============================================
  // MARK ALL AS READ
  // ============================================

  const markAllAsRead = async () => {
    try {
      const response = await fetch(
        `${NOTIFICATIONS_API}/read-all`,
        {
          method: "PATCH",
          headers: getHeaders(),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to mark all as read."
        );
      }

      await fetchNotifications();
    } catch (err) {
      console.error("Mark all read error:", err);
      setError(err.message);
    }
  };

  // ============================================
  // DELETE NOTIFICATION
  // ============================================

  const deleteNotification = async (id) => {
    try {
      const response = await fetch(
        `${NOTIFICATIONS_API}/${id}`,
        {
          method: "DELETE",
          headers: getHeaders(),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to delete notification."
        );
      }

      await fetchNotifications();
    } catch (err) {
      console.error(
        "Delete notification error:",
        err
      );

      setError(err.message);
    }
  };

  // ============================================
  // NOTIFICATION ICON
  // ============================================

  const getNotificationIcon = (type) => {
    switch (type) {
      case "Low Stock":
        return (
          <Package
            size={19}
            className="text-orange-600"
          />
        );

      case "Expiry":
        return (
          <AlertTriangle
            size={19}
            className="text-red-600"
          />
        );

      case "New Sale":
        return (
          <ShoppingCart
            size={19}
            className="text-emerald-600"
          />
        );

      case "New Purchase":
        return (
          <Package
            size={19}
            className="text-blue-600"
          />
        );

      default:
        return (
          <Bell
            size={19}
            className="text-gray-500"
          />
        );
    }
  };

  // ============================================
  // NOTIFICATION BACKGROUND
  // ============================================

  const getNotificationBackground = (type) => {
    switch (type) {
      case "Low Stock":
        return "bg-orange-50";

      case "Expiry":
        return "bg-red-50";

      case "New Sale":
        return "bg-emerald-50";

      case "New Purchase":
        return "bg-blue-50";

      default:
        return "bg-gray-100";
    }
  };

  // ============================================
  // TIME FORMAT
  // ============================================

  const formatTime = (date) => {
    if (!date) return "";

    const notificationDate = new Date(date);

    if (Number.isNaN(notificationDate.getTime())) {
      return "";
    }

    return notificationDate.toLocaleString("en-PK", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // ============================================
  // FILTER NOTIFICATIONS
  // ============================================

  const filteredNotifications = notifications.filter(
    (notification) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "unread" &&
          !notification.isRead);

      const searchText = searchQuery.toLowerCase();

      const matchesSearch =
        (notification.title || "")
          .toLowerCase()
          .includes(searchText) ||
        (notification.message || "")
          .toLowerCase()
          .includes(searchText) ||
        (notification.type || "")
          .toLowerCase()
          .includes(searchText);

      return matchesFilter && matchesSearch;
    }
  );

  // ============================================
  // DATE
  // ============================================

  const currentDate = new Date().toLocaleDateString(
    "en-PK",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );

  // ============================================
  // NOTIFICATION PANEL
  // ============================================

  const notificationPanel = showNotifications
    ? createPortal(
        <>
          <div
            className="fixed inset-0 z-[9998] bg-black/30 sm:bg-transparent"
            onClick={() =>
              setShowNotifications(false)
            }
          />

          <div
            ref={panelRef}
            className="
              fixed z-[9999]
              top-16 left-2 right-2
              w-auto
              max-h-[calc(100dvh-80px)]
              bg-white border border-gray-200
              rounded-2xl shadow-2xl
              overflow-hidden
              flex flex-col

              sm:top-[76px]
              sm:left-auto sm:right-5
              sm:w-[390px]
              sm:max-w-[calc(100vw-24px)]
              sm:max-h-[min(650px,calc(100dvh-100px))]
            "
            role="dialog"
            aria-label="Notifications"
          >
            {/* HEADER */}

            <div className="flex items-center justify-between gap-2 p-4 border-b border-gray-100 shrink-0">
              <div>
                <h3 className="font-bold text-gray-800">
                  Notifications
                </h3>

                <p className="text-xs text-gray-500 mt-1">
                  {unreadCount} unread notifications
                </p>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={fetchNotifications}
                  disabled={loading}
                  title="Refresh notifications"
                  className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition"
                >
                  <RefreshCw
                    size={17}
                    className={
                      loading ? "animate-spin" : ""
                    }
                  />
                </button>

                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllAsRead}
                    title="Mark all as read"
                    className="p-2 rounded-lg text-emerald-600 hover:bg-emerald-50 transition"
                  >
                    <CheckCheck size={18} />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setShowNotifications(false)
                  }
                  className="p-2 rounded-lg text-gray-400 hover:bg-gray-100 transition"
                  aria-label="Close notifications"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* FILTER TABS */}

            <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100 shrink-0">
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={`px-3 py-2 rounded-lg text-xs font-semibold transition ${
                  filter === "all"
                    ? "bg-emerald-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                All ({notifications.length})
              </button>

              <button
                type="button"
                onClick={() => setFilter("unread")}
                className={`px-3 py-2 rounded-lg text-xs font-semibold transition ${
                  filter === "unread"
                    ? "bg-emerald-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                Unread ({unreadCount})
              </button>
            </div>

            {/* SEARCH */}

            <div className="px-4 py-3 border-b border-gray-100 shrink-0">
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3 top-3 text-gray-400"
                />

                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) =>
                    setSearchQuery(e.target.value)
                  }
                  placeholder="Search notifications..."
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-3 py-2.5 text-xs outline-none focus:border-emerald-500 transition"
                />
              </div>
            </div>

            {/* NOTIFICATION LIST */}

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
              {loading && notifications.length === 0 ? (
                <div className="py-12 flex flex-col items-center gap-3">
                  <RefreshCw
                    size={25}
                    className="animate-spin text-emerald-600"
                  />

                  <p className="text-xs text-gray-500">
                    Loading notifications...
                  </p>
                </div>
              ) : error && notifications.length === 0 ? (
                <div className="py-10 px-5 text-center">
                  <CircleAlert
                    size={30}
                    className="mx-auto text-red-500 mb-3"
                  />

                  <p className="text-sm font-semibold text-gray-700">
                    Unable to load notifications
                  </p>

                  <p className="text-xs text-gray-500 mt-2 break-words">
                    {error}
                  </p>

                  <button
                    type="button"
                    onClick={fetchNotifications}
                    className="mt-4 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                  >
                    Try Again
                  </button>
                </div>
              ) : filteredNotifications.length === 0 ? (
                <div className="py-12 px-5 text-center">
                  <Bell
                    size={35}
                    className="mx-auto text-gray-300 mb-3"
                  />

                  <p className="text-sm font-semibold text-gray-600">
                    {searchQuery
                      ? "No matching notifications"
                      : filter === "unread"
                        ? "No unread notifications"
                        : "No Notifications"}
                  </p>

                  <p className="text-xs text-gray-400 mt-1">
                    {searchQuery
                      ? "Try another search."
                      : "You are all caught up!"}
                  </p>
                </div>
              ) : (
                filteredNotifications.map(
                  (notification) => (
                    <div
                      key={notification._id}
                      className={`flex gap-3 p-3 sm:p-4 border-b border-gray-50 hover:bg-gray-50 transition ${
                        !notification.isRead
                          ? "bg-emerald-50/40"
                          : ""
                      }`}
                    >
                      <div
                        className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center ${getNotificationBackground(
                          notification.type
                        )}`}
                      >
                        {getNotificationIcon(
                          notification.type
                        )}
                      </div>

                      <div
                        className="flex-1 min-w-0 cursor-pointer"
                        onClick={() => {
                          if (!notification.isRead) {
                            markAsRead(notification._id);
                          }
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-gray-800 break-words">
                            {notification.title ||
                              "Notification"}
                          </p>

                          {!notification.isRead && (
                            <span className="w-2 h-2 shrink-0 rounded-full bg-emerald-500 mt-1.5" />
                          )}
                        </div>

                        <p className="text-xs text-gray-500 mt-1 leading-5 break-words">
                          {notification.message}
                        </p>

                        <div className="flex items-center gap-1 mt-2 text-[10px] text-gray-400">
                          <Clock size={11} />
                          {formatTime(
                            notification.createdAt
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col gap-1 shrink-0">
                        {!notification.isRead && (
                          <button
                            type="button"
                            onClick={() =>
                              markAsRead(notification._id)
                            }
                            title="Mark as read"
                            className="p-2 rounded-lg text-emerald-600 hover:bg-emerald-50 transition"
                          >
                            <Check size={15} />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            deleteNotification(
                              notification._id
                            )
                          }
                          title="Delete notification"
                          className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  )
                )
              )}
            </div>

            {/* FOOTER */}

            <div className="p-3 bg-gray-50 flex items-center justify-between gap-2 shrink-0">
              <span className="text-[10px] sm:text-[11px] text-gray-500">
                Auto refresh: 30 seconds
              </span>

              <button
                type="button"
                onClick={fetchNotifications}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                Refresh
              </button>
            </div>
          </div>
        </>,
        document.body
      )
    : null;

  // ============================================
  // UI
  // ============================================

  return (
    <>
      <header
        className="relative z-40 bg-white border-b border-gray-100 px-3 sm:px-5 lg:px-8 py-3 sm:py-4 flex flex-wrap items-center justify-between gap-3"
        style={{
          fontFamily: "Arial, Helvetica, sans-serif",
        }}
      >
        {/* LEFT SECTION */}

        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={() => setIsOpen?.(true)}
            className="md:hidden p-2 rounded-lg hover:bg-gray-100 transition"
            aria-label="Open sidebar"
          >
            <Menu size={22} />
          </button>

          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden border border-gray-100 shrink-0">
            <img
              src={logo}
              alt="Rajput Medical Store"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="min-w-0">
            <h2 className="text-base sm:text-xl font-bold text-gray-800 tracking-tight truncate">
              RAJPUT MEDICAL STORE
            </h2>

            <p className="text-[11px] sm:text-xs text-gray-500 mt-1 truncate">
              Welcome back, {currentUser.name}!
            </p>
          </div>
        </div>

        {/* RIGHT SECTION */}

        <div className="flex items-center gap-2 sm:gap-3 ml-auto">
          {/* DATE */}

          <div className="hidden lg:flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2.5">
            <CalendarDays
              size={17}
              className="text-emerald-600"
            />

            <span className="text-xs font-medium text-gray-600">
              {currentDate}
            </span>
          </div>

          {/* SEARCH */}

          <div className="relative hidden sm:block">
            <Search
              size={18}
              className="absolute left-3 top-3 text-gray-400"
            />

            <input
              type="text"
              placeholder="Search..."
              className="w-32 lg:w-52 bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:bg-white transition"
            />
          </div>

          {/* STAFF MODE */}

          {isAdmin && (
            <button
              type="button"
              onClick={handleStaffMode}
              title="Open Point of Sale"
              className="
                flex items-center gap-2
                px-3 sm:px-4 py-2.5
                rounded-xl border border-emerald-200
                bg-emerald-50 text-emerald-700
                hover:bg-emerald-100
                hover:border-emerald-300
                transition font-semibold
                text-xs sm:text-sm whitespace-nowrap
              "
            >
              <BriefcaseBusiness size={17} />

              <span className="hidden sm:inline">
                Staff Mode
              </span>

              <span className="sm:hidden">
                Staff
              </span>
            </button>
          )}

          {/* NOTIFICATIONS */}

          <div
            className="relative"
            ref={notificationRef}
          >
            <button
              type="button"
              onClick={() => {
                setShowNotifications((prev) => !prev);
                setSearchQuery("");
              }}
              className="relative p-2.5 sm:p-3 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 transition"
              aria-label="Notifications"
              aria-expanded={showNotifications}
            >
              <Bell size={19} />

              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {unreadCount > 99
                    ? "99+"
                    : unreadCount}
                </span>
              )}
            </button>
          </div>

          {/* PROFILE */}

          <div className="flex items-center gap-2 p-1.5 pr-2 rounded-xl">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold overflow-hidden">
              {currentUser.name?.trim() ? (
                currentUser.name
                  .trim()
                  .charAt(0)
                  .toUpperCase()
              ) : (
                <UserRound size={18} />
              )}
            </div>

            <div className="hidden sm:block text-left max-w-[120px]">
              <p className="text-sm font-semibold text-gray-800 truncate">
                {currentUser.name}
              </p>

              <p className="text-[11px] text-gray-500 capitalize">
                {currentUser.role}
              </p>
            </div>

            <ChevronDown
              size={15}
              className="text-gray-400 hidden sm:block"
            />
          </div>
        </div>
      </header>

      {/* PORTAL NOTIFICATION PANEL */}

      {notificationPanel}
    </>
  );
}

export default Header;
