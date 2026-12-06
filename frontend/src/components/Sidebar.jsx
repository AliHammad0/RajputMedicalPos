
import {
  LayoutDashboard,
  ShoppingCart,
  Pill,
  Tags,
  Users,
  Truck,
  Package,
  History,
  BarChart3,
  Settings,
  LogOut,
  X,
  UserCog,
  BookOpen,
} from "lucide-react";

import { NavLink, useNavigate } from "react-router-dom";

// ================================================
// ADMIN MENU
// ================================================

const adminMenuItems = [
  {
    name: "Dashboard",
    path: "/",
    icon: LayoutDashboard,
  },
  {
    name: "Point of Sale",
    path: "/sales",
    icon: ShoppingCart,
  },
  {
    name: "Medicines",
    path: "/medicines",
    icon: Pill,
  },
  {
    name: "Categories",
    path: "/categories",
    icon: Tags,
  },
  {
    name: "Customers",
    path: "/customers",
    icon: Users,
  },
  {
    name: "Suppliers",
    path: "/suppliers",
    icon: Truck,
  },
  {
    name: "Purchases",
    path: "/purchases",
    icon: Package,
  },
  {
    name: "Supplier Ledger",
    path: "/supplier-ledger",
    icon: BookOpen,
  },
  {
    name: "Sales History",
    path: "/sales-history",
    icon: History,
  },
  {
    name: "Reports",
    path: "/reports",
    icon: BarChart3,
  },
  {
    name: "Staff Management",
    path: "/staff-management",
    icon: UserCog,
  },
];

// ================================================
// STAFF MENU
// Dashboard Removed
// ================================================

const staffMenuItems = [
  {
    name: "Point of Sale",
    path: "/sales",
    icon: ShoppingCart,
  },
  {
    name: "Customers",
    path: "/customers",
    icon: Users,
  },
  {
    name: "Purchases",
    path: "/purchases",
    icon: Package,
  },
  {
    name: "Supplier Ledger",
    path: "/supplier-ledger",
    icon: BookOpen,
  },
  {
    name: "Sales History",
    path: "/sales-history",
    icon: History,
  },
];

// ================================================
// SIDEBAR
// ================================================

function Sidebar({ isOpen, setIsOpen }) {
  const navigate = useNavigate();

  // Current User
  const getUser = () => {
    try {
      return JSON.parse(
        localStorage.getItem("user") || "{}"
      );
    } catch {
      return {};
    }
  };

  const user = getUser();

  const isAdmin = user.role === "admin";
  const isStaff = user.role === "staff";

  const menuItems = isAdmin
    ? adminMenuItems
    : isStaff
      ? staffMenuItems
      : [];

  // ==============================================
  // LOGOUT
  // ==============================================

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("name");
    localStorage.removeItem("email");

    sessionStorage.clear();

    setIsOpen?.(false);

    navigate("/login", {
      replace: true,
    });
  };

  // ==============================================
  // RENDER
  // ==============================================

  return (
    <>
      {/* Mobile Overlay */}

      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}

      <aside
        className={`
          fixed left-0 top-0 z-50 m-0
          flex h-screen w-64 flex-col
          bg-[#153b35] font-[Arial] text-white
          shadow-xl transition-transform duration-300
          ${
            isOpen
              ? "translate-x-0"
              : "-translate-x-full"
          }
          md:translate-x-0
        `}
      >
        {/* LOGO */}

        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-6 py-7">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500">
              <Pill size={25} />
            </div>

            <div>
              <h1 className="text-2xl font-bold">
                RAJPUT
                <span className="text-emerald-400">
                  {" "}POS
                </span>
              </h1>

              <p className="text-[14px] tracking-widest text-gray-400">
                PHARMACY SYSTEM
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="text-gray-300 hover:text-white md:hidden"
          >
            <X size={22} />
          </button>
        </div>

        {/* USER ROLE */}

        <div className="mx-4 mt-5 flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300">
            <UserCog size={19} />
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">
              {user.name || "User"}
            </p>

            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-emerald-400">
              {user.role || "Unknown"}
            </p>
          </div>
        </div>

        {/* NAVIGATION */}

        <div className="flex-1 overflow-y-auto px-4 py-7">
          <p className="mb-4 px-3 text-xs font-semibold tracking-widest text-gray-400">
            MAIN MENU
          </p>

          <nav className="space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.name}
                  to={item.path}
                  end={item.path === "/"}
                  onClick={() => setIsOpen?.(false)}
                  className={({ isActive }) =>
                    `
                      flex w-full items-center gap-3
                      rounded-xl px-4 py-3 text-sm
                      font-medium transition-all duration-200
                      ${
                        isActive
                          ? "bg-emerald-500 text-white shadow-lg"
                          : "text-gray-300 hover:bg-white/10 hover:text-white"
                      }
                    `
                  }
                >
                  <Icon size={19} />
                  {item.name}
                </NavLink>
              );
            })}
          </nav>

          {/* ADMIN PREFERENCES */}

          {isAdmin && (
            <>
              <p className="mb-4 mt-9 px-3 text-xs font-semibold tracking-widest text-gray-400">
                PREFERENCES
              </p>

              <button
                type="button"
                onClick={() => {
                  setIsOpen?.(false);
                  navigate("/settings");
                }}
                className="
                  flex w-full items-center gap-3
                  rounded-xl px-4 py-3 text-sm
                  text-gray-300 transition
                  hover:bg-white/10 hover:text-white
                "
              >
                <Settings size={19} />
                Settings
              </button>
            </>
          )}
        </div>

        {/* LOGOUT */}

        <div className="shrink-0 border-t border-white/10 p-4">
          <button
            type="button"
            onClick={handleLogout}
            className="
              flex w-full items-center gap-3
              rounded-xl p-3 text-sm text-red-300
              transition hover:bg-red-500/10
            "
          >
            <LogOut size={19} />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
