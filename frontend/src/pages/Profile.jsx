import { useState, useRef } from "react";
import { Camera } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api, { API_BASE_URL } from "../services/api";
import { uploadPhoto } from "../services/userService";
import PageHeader from "../components/ui/PageHeader";
import Card, { CardHeader } from "../components/ui/Card";
import { Field, Input } from "../components/ui/Field";
import Button from "../components/ui/Button";
import Alert from "../components/ui/Alert";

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
    <div>
      <PageHeader title="Profil" subtitle="Gérer vos informations personnelles" />

      {message && <Alert type="success" className="mb-4">{message}</Alert>}
      {error && <Alert type="error" className="mb-4">{error}</Alert>}

      {/* Photo de profil */}
      <Card className="mb-6 p-8 flex items-center gap-7">
        <div className="relative shrink-0">
          <div className="w-28 h-28 rounded-full bg-brand-100 flex items-center justify-center overflow-hidden border-4 border-brand-700 shadow-card">
            {user?.photo ? (
              <img
                src={`${API_BASE_URL}${user.photo}`}
                alt="avatar"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-4xl font-bold text-brand-700">
                {user?.nom?.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <button
            onClick={handlePhotoClick}
            disabled={uploading}
            className="absolute bottom-0 right-0 bg-brand-700 hover:bg-brand-800 text-white p-2.5 rounded-full border-2 border-white transition-all hover:scale-110 active:scale-90"
          >
            <Camera size={18} />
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
          <p className="text-xl font-bold text-gray-800">{user?.nom}</p>
          <p className="text-sm text-gray-500 mt-1">{user?.email}</p>
          <span
            className={`inline-flex items-center mt-3 px-3 py-1 rounded-full text-xs font-medium ring-1 ring-inset ${
              user?.role === "admin"
                ? "bg-brand-50 text-brand-700 ring-brand-200"
                : "bg-gray-100 text-gray-700 ring-gray-200"
            }`}
          >
            {user?.role === "admin" ? "Administrateur" : "Responsable Maintenance"}
          </span>
          {uploading && <p className="text-xs text-brand-700 mt-2">Envoi en cours...</p>}
        </div>
      </Card>

      <div className="flex flex-col gap-6">
        {/* Infos */}
        <Card className="p-6">
          <CardHeader
            title={<span className="text-base">Informations personnelles</span>}
            subtitle="Votre nom et votre adresse email"
          />
          <form onSubmit={handleUpdateProfile} className="space-y-4 max-w-md">
            <Field label="Nom complet">
              <Input value={nom} onChange={(e) => setNom(e.target.value)} />
            </Field>
            <Field label="Email">
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Button type="submit" fullWidth>
              Mettre à jour
            </Button>
          </form>
        </Card>

        {/* Mot de passe */}
        <Card className="p-6">
          <CardHeader
            title={<span className="text-base">Changer le mot de passe</span>}
            subtitle="Choisissez un mot de passe robuste"
          />
          <form onSubmit={handleUpdatePassword} className="space-y-4 max-w-md">
            <Field label="Mot de passe actuel">
              <Input
                type="password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                required
              />
            </Field>
            <Field label="Nouveau mot de passe">
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </Field>
            <Button type="submit" fullWidth>
              Changer le mot de passe
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
