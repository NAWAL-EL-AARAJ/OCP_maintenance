import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Cog,
  Activity,
  History,
  FileText,
  Bell,
  BookOpen,
  BarChart3,
  Users,
  User,
  LogOut,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Sidebar() {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === "admin";

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition ${
      isActive
        ? "bg-green-700 text-white"
        : "text-gray-600 hover:bg-green-50 hover:text-green-700"
    }`;

  return (
    <aside className="w-64 bg-white border-r border-gray-200 h-screen flex flex-col fixed left-0 top-0">
      <div className="p-6 border-b border-gray-200">
        <h1 className="text-lg font-bold text-green-700">OCP</h1>
        <p className="text-xs text-gray-500">Maintenance Prédictive</p>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        <NavLink to="/dashboard" className={linkClass}>
          <LayoutDashboard size={18} />
          Dashboard
        </NavLink>

        <NavLink to="/machines" className={linkClass}>
          <Cog size={18} />
          Machines
        </NavLink>

        <NavLink to="/predictions/new" className={linkClass}>
          <Activity size={18} />
          Nouvelle prédiction
        </NavLink>

        <NavLink to="/predictions" end className={linkClass}>
          <History size={18} />
          Historique
        </NavLink>

        <NavLink to="/reports" className={linkClass}>
          <FileText size={18} />
          Rapports
        </NavLink>

        <NavLink to="/notifications" className={linkClass}>
          <Bell size={18} />
          Alertes
        </NavLink>

        <NavLink to="/documentation" className={linkClass}>
          <BookOpen size={18} />
          Documentation
        </NavLink>

        {isAdmin && (
          <>
            <div className="pt-4 pb-1 px-4 text-xs font-semibold text-gray-400 uppercase">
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

      {/* Profil + Déconnexion en bas de la sidebar */}
      <div className="p-4 border-t border-gray-200 space-y-1">
        <NavLink to="/profil" className={linkClass}>
          {user?.photo ? (
            <img
              src={`http://127.0.0.1:8000${user.photo}`}
              alt="avatar"
              className="w-[18px] h-[18px] rounded-full object-cover"
            />
          ) : (
            <User size={18} />
          )}
          <span className="truncate">{user?.nom || "Profil"}</span>
        </NavLink>

        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition"
        >
          <LogOut size={18} />
          Déconnexion
        </button>
      </div>
    </aside>
  );
}