import { useState, useEffect, useRef } from "react";
import { Camera } from "lucide-react";
import Modal from "./ui/Modal";
import { Field, Input, Select } from "./ui/Field";
import Button from "./ui/Button";
import Alert from "./ui/Alert";
import { uploadUserPhoto } from "../services/userService";
import { API_BASE_URL } from "../services/api";

const EMPTY_FORM = {
  nom: "",
  email: "",
  password: "",
  role: "maintenance",
};

export default function UserFormModal({ user, onClose, onSubmit }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [photo, setPhoto] = useState(user?.photo || null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef(null);
  const isEdit = !!user;

  useEffect(() => {
    if (user) {
      setForm({ nom: user.nom, email: user.email, password: "", role: user.role });
      setPhoto(user.photo || null);
    } else {
      setForm(EMPTY_FORM);
      setPhoto(null);
    }
  }, [user]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handlePhotoClick = () => fileInputRef.current?.click();

  const handlePhotoChange = async (e) => {
    const file = e.target.files[0];
    if (!file || !user) return;
    setUploadingPhoto(true);
    setError("");
    try {
      const data = await uploadUserPhoto(user.id, file);
      setPhoto(data.photo);
    } catch (err) {
      setError(err.response?.data?.detail || "Erreur lors de l'envoi de la photo");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload = isEdit
        ? { nom: form.nom, email: form.email, role: form.role }
        : form;
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || "Erreur");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title={isEdit ? "Modifier l'utilisateur" : "Nouvel utilisateur"} onClose={onClose}>
      {error && <Alert type="error" className="mb-4">{error}</Alert>}

      {isEdit && (
        <div className="flex items-center gap-4 mb-4 pb-4 border-b border-gray-100">
          <div className="relative shrink-0">
            <div className="w-16 h-16 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center overflow-hidden text-xl font-bold border-2 border-brand-100">
              {photo ? (
                <img
                  src={`${API_BASE_URL}${photo}`}
                  alt={user.nom}
                  className="w-full h-full object-cover"
                />
              ) : (
                user.nom?.charAt(0).toUpperCase()
              )}
            </div>
            <button
              type="button"
              onClick={handlePhotoClick}
              disabled={uploadingPhoto}
              className="absolute -bottom-1 -right-1 bg-brand-700 hover:bg-brand-800 text-white p-1.5 rounded-full border-2 border-white transition-all hover:scale-110 active:scale-90"
            >
              <Camera size={13} />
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
            <p className="text-sm font-medium text-gray-700">Photo de profil</p>
            <p className="text-xs text-gray-400">{uploadingPhoto ? "Envoi en cours..." : "Clique sur l'appareil photo pour la changer"}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        <Field label="Nom">
          <Input name="nom" value={form.nom} onChange={handleChange} required />
        </Field>

        <Field label="Email">
          <Input type="email" name="email" value={form.email} onChange={handleChange} required />
        </Field>

        {!isEdit && (
          <Field label="Mot de passe">
            <Input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              required
            />
          </Field>
        )}

        <Field label="Rôle">
          <Select name="role" value={form.role} onChange={handleChange}>
            <option value="maintenance">Responsable Maintenance</option>
            <option value="admin">Administrateur</option>
          </Select>
        </Field>

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} fullWidth>
            Annuler
          </Button>
          <Button type="submit" loading={loading} fullWidth>
            {loading ? "Enregistrement..." : "Enregistrer"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
