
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
} from "lucide-react";

import { NavLink, useNavigate } from "react-router-dom";

const menuItems = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "Point of Sale", path: "/sales", icon: ShoppingCart },
  { name: "Medicines", path: "/medicines", icon: Pill },
  { name: "Categories", path: "/categories", icon: Tags },
  { name: "Customers", path: "/customers", icon: Users },
  { name: "Suppliers", path: "/suppliers", icon: Truck },
  { name: "Purchases", path: "/purchases", icon: Package },
  { name: "Sales History", path: "/sales-history", icon: History },
  { name: "Reports", path: "/reports", icon: BarChart3 },
];

function Sidebar({ isOpen, setIsOpen }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("name");
    localStorage.removeItem("email");

    sessionStorage.clear();

    setIsOpen?.(false);

    navigate("/login", { replace: true });
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside
        className={`fixed left-0 top-0 z-50 m-0 flex h-screen w-64 flex-col bg-[#153b35] font-[Arial] text-white shadow-xl transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0`}
      >
        {/* Logo */}
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-6 py-7">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500">
              <Pill size={25} />
            </div>

            <div>
              <h1 className="text-2xl font-bold">
                RAJPUT<span className="text-emerald-400"> POS</span>
              </h1>

              <p className="text-[14px] tracking-widest text-gray-400">
                PHARMACY SYSTEM
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsOpen(false)}
            className="text-gray-300 hover:text-white md:hidden"
          >
            <X size={22} />
          </button>
        </div>

        {/* Navigation */}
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
                    `flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? "bg-emerald-500 text-white shadow-lg"
                        : "text-gray-300 hover:bg-white/10 hover:text-white"
                    }`
                  }
                >
                  <Icon size={19} />
                  {item.name}
                </NavLink>
              );
            })}
          </nav>

          {/* Preferences */}
          <p className="mb-4 mt-9 px-3 text-xs font-semibold tracking-widest text-gray-400">
            PREFERENCES
          </p>

          <button
            onClick={() => navigate("/settings")}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-300 transition hover:bg-white/10 hover:text-white"
          >
            <Settings size={19} />
            Settings
          </button>
        </div>

        {/* Logout */}
        <div className="shrink-0 border-t border-white/10 p-4">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl p-3 text-sm text-red-300 transition hover:bg-red-500/10"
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
