
import { ArrowUpRight, ArrowDownRight } from "lucide-react";

function StatCard({ title, value, change, icon: Icon, color, positive = true }) {
  return (
    <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition duration-300">

      <div className="flex justify-between items-center">
        <p className="text-sm font-medium text-gray-500">
          {title}
        </p>

        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
          {Icon && <Icon size={23} />}
        </div>
      </div>

      <h3 className="text-2xl font-bold text-gray-800 mt-5">
        {value}
      </h3>

      <div className="flex items-center gap-1 mt-3">
        {positive ? (
          <ArrowUpRight size={16} className="text-emerald-600" />
        ) : (
          <ArrowDownRight size={16} className="text-red-500" />
        )}

        <span className={`text-xs font-semibold ${
          positive ? "text-emerald-600" : "text-red-500"
        }`}>
          {change}
        </span>

        <span className="text-xs text-gray-400 ml-1">
          vs last month
        </span>
      </div>

    </div>
  );
}

export default StatCard;
