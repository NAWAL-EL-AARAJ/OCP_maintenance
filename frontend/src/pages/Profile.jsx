import { useState, useRef } from "react";
import { Camera } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import { uploadPhoto } from "../services/userService";

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [nom, setNom] = useState(user?.nom || "");
  const [email, setEmail] = useState(user?.email || "");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const handlePhotoClick = () => fileInputRef.current?.click();

  const handlePhotoChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      await uploadPhoto(file);
      await refreshUser();
      setMessage("Photo mise à jour");
    } catch (err) {
      setError("Erreur lors de l'envoi de la photo");
    } finally {
      setUploading(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await api.put("/users/me/profile", { nom, email });
      await refreshUser();
      setMessage("Profil mis à jour avec succès");
    } catch (err) {
      setError(err.response?.data?.detail || "Erreur");
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await api.put("/users/me/password", {
        old_password: oldPassword,
        new_password: newPassword,
      });
      setMessage("Mot de passe mis à jour avec succès");
      setOldPassword("");
      setNewPassword("");
    } catch (err) {
      setError(err.response?.data?.detail || "Erreur");
    }
  };

  return (
    <div className="max-w-xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Profil</h1>
        <p className="text-gray-500 mt-1">Gérer vos informations personnelles</p>
      </div>

      {message && (
        <div className="bg-green-50 text-green-700 text-sm p-3 rounded-lg mb-4">{message}</div>
      )}
      {error && (
        <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg mb-4">{error}</div>
      )}

      {/* Photo de profil */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6 flex items-center gap-5">
        <div className="relative">
          <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center overflow-hidden border-2 border-green-700">
            {user?.photo ? (
              <img
                src={`http://127.0.0.1:8000${user.photo}`}
                alt="avatar"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-2xl font-bold text-green-700">
                {user?.nom?.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <button
            onClick={handlePhotoClick}
            disabled={uploading}
            className="absolute -bottom-1 -right-1 bg-green-700 hover:bg-green-800 text-white p-1.5 rounded-full border-2 border-white"
          >
            <Camera size={14} />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            className="hidden"
          />
        </div>
        <div>
          <p className="font-semibold text-gray-800">{user?.nom}</p>
          <p className="text-sm text-gray-500">{user?.role === "admin" ? "Administrateur" : "Responsable Maintenance"}</p>
          {uploading && <p className="text-xs text-green-700 mt-1">Envoi en cours...</p>}
        </div>
      </div>

      {/* Infos */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <h3 className="font-semibold text-gray-800 mb-4">Informations personnelles</h3>
        <form onSubmit={handleUpdateProfile} className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nom complet</label>
            <input
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-700"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-700"
            />
          </div>
          <button
            type="submit"
            className="bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded-lg text-sm font-medium"
          >
            Mettre à jour
          </button>
        </form>
      </div>

      {/* Mot de passe */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="font-semibold text-gray-800 mb-4">Changer le mot de passe</h3>
        <form onSubmit={handleUpdatePassword} className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mot de passe actuel</label>
            <input
              type="password"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-700"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nouveau mot de passe</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-700"
            />
          </div>
          <button
            type="submit"
            className="bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded-lg text-sm font-medium"
          >
            Changer le mot de passe
          </button>
        </form>
      </div>
    </div>
  );
}