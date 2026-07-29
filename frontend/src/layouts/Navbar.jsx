import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, User as UserIcon, LogOut, Menu } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { API_BASE_URL } from "../services/api";

const ROLE_LABELS = {
  admin: "Administrateur",
  maintenance: "Responsable Maintenance",
};

export default function Navbar({ sidebarOpen, onToggleSidebar }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const Avatar = ({ size = "w-8 h-8", textSize = "text-xs" }) => (
    <div
      className={`${size} rounded-full bg-brand-100 text-brand-700 flex items-center justify-center overflow-hidden ${textSize} font-bold shrink-0`}
    >
      {user?.photo ? (
        <img
          src={`${API_BASE_URL}${user.photo}`}
          alt="avatar"
          className="w-full h-full object-cover"
        />
      ) : (
        user?.nom?.charAt(0).toUpperCase()
      )}
    </div>
  );

  return (
    <header
      className={`h-16 bg-white/80 backdrop-blur-sm border-b border-gray-200 flex items-center justify-between px-6 fixed top-0 right-0 z-10 animate-fade-in transition-[left] duration-200 ${
        sidebarOpen ? "left-64" : "left-0"
      }`}
    >
      <div className="flex items-center gap-4">
        <button
          onClick={onToggleSidebar}
          className="text-gray-500 hover:text-gray-700 hover:bg-gray-100 active:scale-90 rounded-lg p-2 transition-all"
          title={sidebarOpen ? "Réduire le menu" : "Afficher le menu"}
        >
          <Menu size={20} />
        </button>
        <h2 className="text-sm text-gray-500">
          Bienvenue, <span className="font-semibold text-gray-800">{user?.nom}</span>
        </h2>
      </div>

      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full hover:bg-gray-100 transition-colors"
        >
          <Avatar />
          <ChevronDown
            size={14}
            className={`text-gray-400 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
          />
        </button>

        {open && (
          <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl border border-gray-200 shadow-lifted p-4 animate-scale-in origin-top-right">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-100">
              <Avatar size="w-11 h-11" textSize="text-base" />
              <div className="min-w-0">
                <p className="font-semibold text-gray-800 truncate">{user?.nom}</p>
                <p className="text-xs text-gray-500 truncate">{user?.email}</p>
              </div>
            </div>

            <p className="text-xs text-gray-400 mt-3">
              {ROLE_LABELS[user?.role] || "Utilisateur"}
            </p>

            <div className="mt-3 pt-1 space-y-1">
              <button
                onClick={() => {
                  setOpen(false);
                  navigate("/profil");
                }}
                className="w-full flex items-center gap-2 px-2 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-50 hover:text-brand-700 transition-colors"
              >
                <UserIcon size={16} />
                Mon profil
              </button>
              <button
                onClick={logout}
                className="w-full flex items-center gap-2 px-2 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut size={16} />
                Déconnexion
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
