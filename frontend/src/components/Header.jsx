
import { useEffect, useState } from "react";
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
} from "lucide-react";

const NOTIFICATIONS_API = "http://localhost:8080/api/notifications";

function Header({ setIsOpen }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [loading, setLoading] = useState(false);

  // Load Notifications
  const fetchNotifications = async () => {
    try {
      setLoading(true);

      const response = await fetch(NOTIFICATIONS_API);
      const result = await response.json();

      if (response.ok && result.success) {
        setNotifications(result.data || []);
        setUnreadCount(
          result.unreadCount ??
            (result.data || []).filter((item) => !item.isRead).length
        );
      }
    } catch (error) {
      console.error("Notification fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  // Initial Load + Auto Refresh
  useEffect(() => {
    fetchNotifications();

    const interval = setInterval(() => {
      fetchNotifications();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  // Mark Single Notification as Read
  const markAsRead = async (id) => {
    try {
      const response = await fetch(
        `${NOTIFICATIONS_API}/${id}/read`,
        { method: "PATCH" }
      );

      if (response.ok) {
        await fetchNotifications();
      }
    } catch (error) {
      console.error("Mark notification read error:", error);
    }
  };

  // Mark All as Read
  const markAllAsRead = async () => {
    try {
      const response = await fetch(`${NOTIFICATIONS_API}/read-all`, {
        method: "PATCH",
      });

      if (response.ok) {
        await fetchNotifications();
      }
    } catch (error) {
      console.error("Mark all read error:", error);
    }
  };

  // Delete Notification
  const deleteNotification = async (id) => {
    try {
      const response = await fetch(`${NOTIFICATIONS_API}/${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        await fetchNotifications();
      }
    } catch (error) {
      console.error("Delete notification error:", error);
    }
  };

  // Notification Icon
  const getNotificationIcon = (type) => {
    switch (type) {
      case "Low Stock":
        return <Package size={18} className="text-orange-600" />;

      case "Expiry":
        return <AlertTriangle size={18} className="text-red-600" />;

      case "New Sale":
        return <ShoppingCart size={18} className="text-emerald-600" />;

      case "New Purchase":
        return <Package size={18} className="text-blue-600" />;

      default:
        return <Bell size={18} className="text-gray-500" />;
    }
  };

  // Time Format
  const formatTime = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleString("en-PK", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <header
      className="bg-white border-b border-gray-100 px-5 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4"
      style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
    >
      {/* Left */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => setIsOpen?.(true)}
          className="md:hidden p-2 rounded-lg hover:bg-gray-100 transition"
        >
          <Menu size={22} />
        </button>

        <div>
          <h2 className="text-xl font-bold text-gray-800 tracking-tight">
            RAJPUT MEDICAL STORE
          </h2>

          <p className="text-xs text-gray-500 mt-1">
            Welcome back! Have a productive day.
          </p>
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-3">
        {/* Date */}
        <div className="hidden lg:flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2.5">
          <CalendarDays size={17} className="text-emerald-600" />

          <span className="text-xs font-medium text-gray-600">
            {new Date().toLocaleDateString("en-PK", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </span>
        </div>

        {/* Search */}
        <div className="relative hidden sm:block">
          <Search
            size={18}
            className="absolute left-3 top-3 text-gray-400"
          />

          <input
            type="text"
            placeholder="Search..."
            className="w-40 lg:w-56 bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:bg-white transition"
          />
        </div>

        {/* Notification */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications((prev) => !prev)}
            className="relative p-3 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 transition"
          >
            <Bell size={19} />

            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {/* Notification Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 top-14 z-50 w-[340px] sm:w-[390px] max-w-[calc(100vw-24px)] bg-white border border-gray-200 rounded-2xl shadow-xl overflow-hidden">
              {/* Dropdown Header */}
              <div className="flex items-center justify-between p-4 border-b border-gray-100">
                <div>
                  <h3 className="font-bold text-gray-800">
                    Notifications
                  </h3>

                  <p className="text-xs text-gray-500 mt-1">
                    {unreadCount} unread notifications
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllAsRead}
                      title="Mark all as read"
                      className="p-2 rounded-lg text-emerald-600 hover:bg-emerald-50 transition"
                    >
                      <CheckCheck size={18} />
                    </button>
                  )}

                  <button
                    onClick={() => setShowNotifications(false)}
                    className="p-2 rounded-lg text-gray-400 hover:bg-gray-100 transition"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Notification List */}
              <div className="max-h-[380px] overflow-y-auto">
                {loading && notifications.length === 0 ? (
                  <div className="py-10 flex justify-center">
                    <RefreshCw
                      size={22}
                      className="animate-spin text-emerald-600"
                    />
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="py-12 text-center">
                    <Bell
                      size={35}
                      className="mx-auto text-gray-300 mb-3"
                    />

                    <p className="text-sm font-semibold text-gray-600">
                      No Notifications
                    </p>

                    <p className="text-xs text-gray-400 mt-1">
                      You are all caught up!
                    </p>
                  </div>
                ) : (
                  notifications.map((notification) => (
                    <div
                      key={notification._id}
                      className={`flex gap-3 p-4 border-b border-gray-50 hover:bg-gray-50 transition ${
                        !notification.isRead ? "bg-emerald-50/40" : ""
                      }`}
                    >
                      <div className="w-10 h-10 shrink-0 rounded-xl bg-gray-100 flex items-center justify-center">
                        {getNotificationIcon(notification.type)}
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
                          <p className="text-sm font-semibold text-gray-800">
                            {notification.title}
                          </p>

                          {!notification.isRead && (
                            <span className="w-2 h-2 shrink-0 rounded-full bg-emerald-500 mt-1.5"></span>
                          )}
                        </div>

                        <p className="text-xs text-gray-500 mt-1 leading-5">
                          {notification.message}
                        </p>

                        <div className="flex items-center gap-1 mt-2 text-[10px] text-gray-400">
                          <Clock size={11} />
                          {formatTime(notification.createdAt)}
                        </div>
                      </div>

                      <button
                        onClick={() =>
                          deleteNotification(notification._id)
                        }
                        title="Delete notification"
                        className="h-fit p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Footer */}
              {notifications.length > 0 && (
                <div className="p-3 bg-gray-50 text-center">
                  <button
                    onClick={fetchNotifications}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    Refresh Notifications
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Profile */}
        <button className="flex items-center gap-2 p-1.5 pr-2 rounded-xl hover:bg-gray-50 transition">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
            A
          </div>

          <div className="hidden sm:block text-left">
            <p className="text-sm font-semibold text-gray-800">
              Admin
            </p>

            <p className="text-[11px] text-gray-500">
              Administrator
            </p>
          </div>

          <ChevronDown
            size={15}
            className="text-gray-400 hidden sm:block"
          />
        </button>
      </div>
    </header>
  );
}

export default Header;
