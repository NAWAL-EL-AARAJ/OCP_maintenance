import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Cog,
  Activity,
  FileText,
  Bell,
  BookOpen,
  History,
  BarChart3,
  Users,
  ClipboardList,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import useUnreadCount from "../hooks/useUnreadCount";

export default function Sidebar({ open }) {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const nonLues = useUnreadCount(Boolean(user));

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
      isActive
        ? "bg-brand-700 text-white shadow-soft"
        : "text-gray-600 hover:bg-brand-50 hover:text-brand-700 hover:translate-x-0.5"
    }`;

  return (
    <aside
      className={`w-64 bg-white border-r border-gray-200 h-screen flex flex-col fixed left-0 top-0 z-30 animate-fade-in transition-transform duration-200 ${
        open ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      <div className="p-6 border-b border-gray-200 flex items-center gap-3">
        <img src="/images/logo.png" alt="OCP" className="w-9 h-9 rounded-lg shadow-soft object-cover" />
        <div>
          <h1 className="text-sm font-bold text-gray-800 leading-tight">OCP</h1>
          <p className="text-xs text-gray-500 leading-tight">Maintenance Prédictive</p>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto scrollbar-thin">
        <NavLink to="/dashboard" className={linkClass}>
          <LayoutDashboard size={18} />
          Dashboard
        </NavLink>

        <NavLink to="/documentation" className={linkClass}>
          <BookOpen size={18} />
          Documentation
        </NavLink>

        <NavLink to="/machines" className={linkClass}>
          <Cog size={18} />
          Machines
        </NavLink>

        <NavLink to="/predictions/new" className={linkClass}>
          <Activity size={18} />
          Nouvelle prédiction
        </NavLink>

        <NavLink to="/reports" className={linkClass}>
          <FileText size={18} />
          Rapports
        </NavLink>

        <NavLink to="/tasks" className={linkClass}>
          <ClipboardList size={18} />
          Tâches
        </NavLink>

        <NavLink to="/notifications" className={linkClass}>
          <Bell size={18} />
          Alertes
          {nonLues > 0 && (
            <span
              className="ml-auto min-w-5 h-5 px-1.5 rounded-full bg-orange-500 text-white text-xs font-semibold flex items-center justify-center tabular-nums"
              title={`${nonLues} alerte(s) non lue(s)`}
            >
              {nonLues > 99 ? "99+" : nonLues}
            </span>
          )}
        </NavLink>

        <NavLink to="/predictions" end className={linkClass}>
          <History size={18} />
          Historique
        </NavLink>

        {isAdmin && (
          <>
            <div className="pt-4 pb-1 px-4 text-xs font-semibold text-gray-400 uppercase tracking-wide">
              Administration
            </div>
            <NavLink to="/statistiques" className={linkClass}>
              <BarChart3 size={18} />
              Statistiques
            </NavLink>
            <NavLink to="/users" className={linkClass}>
              <Users size={18} />
              Utilisateurs
            </NavLink>
          </>
        )}
      </nav>
    </aside>
  );
}
