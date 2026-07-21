import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user } = useAuth();

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center px-6 fixed top-0 left-64 right-0 z-10">
      <h2 className="text-sm text-gray-500">
        Bienvenue, <span className="font-semibold text-gray-800">{user?.nom}</span>
      </h2>
    </header>
  );
}