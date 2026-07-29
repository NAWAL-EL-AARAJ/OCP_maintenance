import { useState, useEffect } from "react";
import { Plus, Pencil, Trash2, Users as UsersIcon } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import UserFormModal from "../components/UserFormModal";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Table, { Th, Tr } from "../components/ui/Table";
import { TableSkeleton } from "../components/ui/Skeleton";
import EmptyState from "../components/ui/EmptyState";
import { getUsers, createUser, updateUser, deleteUser } from "../services/userService";
import { API_BASE_URL } from "../services/api";

const ROLE_LABELS = {
  admin: "Administrateur",
  maintenance: "Responsable Maintenance",
};

export default function Users() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      setUsers(await getUsers());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = () => {
    setEditingUser(null);
    setModalOpen(true);
  };

  const handleEdit = (u) => {
    setEditingUser(u);
    setModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (id === currentUser.id) {
      alert("Vous ne pouvez pas supprimer votre propre compte");
      return;
    }
    if (!confirm("Supprimer cet utilisateur ?")) return;
    await deleteUser(id);
    load();
  };

  const handleSubmit = async (formData) => {
    if (editingUser) {
      await updateUser(editingUser.id, formData);
    } else {
      await createUser(formData);
    }
    load();
  };

  return (
    <div>
      <PageHeader
        title="Utilisateurs"
        subtitle="Gestion des comptes administrateurs et responsables"
        action={
          <Button icon={Plus} onClick={handleCreate}>
            Nouvel utilisateur
          </Button>
        }
      />

      <Table>
        <thead className="bg-gray-50/80 border-b border-gray-200">
          <tr>
            <Th className="text-left lg:px-6 lg:py-4 lg:text-sm">Nom</Th>
            <Th className="text-left lg:px-6 lg:py-4 lg:text-sm">Email</Th>
            <Th className="text-left lg:px-6 lg:py-4 lg:text-sm">Rôle</Th>
            <Th className="text-right lg:px-6 lg:py-4 lg:text-sm">Actions</Th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <TableSkeleton rows={5} cols={4} />
          ) : users.length === 0 ? (
            <tr>
              <td colSpan={4}>
                <EmptyState icon={UsersIcon} title="Aucun utilisateur" />
              </td>
            </tr>
          ) : (
            users.map((u, i) => (
              <Tr key={u.id} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                <td className="px-4 py-3 lg:px-6 lg:py-4 lg:text-[15px] font-medium text-gray-800">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center overflow-hidden text-xs font-bold shrink-0">
                      {u.photo ? (
                        <img
                          src={`${API_BASE_URL}${u.photo}`}
                          alt={u.nom}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        u.nom?.charAt(0).toUpperCase()
                      )}
                    </div>
                    <span>
                      {u.nom} {u.id === currentUser.id && <span className="text-xs text-gray-400">(vous)</span>}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 lg:px-6 lg:py-4 lg:text-[15px] text-gray-600">{u.email}</td>
                <td className="px-4 py-3 lg:px-6 lg:py-4 lg:text-[15px]">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ring-1 ring-inset ${
                      u.role === "admin"
                        ? "bg-brand-50 text-brand-700 ring-brand-200"
                        : "bg-gray-100 text-gray-700 ring-gray-200"
                    }`}
                  >
                    {ROLE_LABELS[u.role]}
                  </span>
                </td>
                <td className="px-4 py-3 lg:px-6 lg:py-4 lg:text-[15px]">
                  <div className="flex justify-end gap-1">
                    <button
                      onClick={() => handleEdit(u)}
                      className="text-gray-400 hover:text-brand-700 hover:bg-brand-50 rounded-md p-1.5 transition-all hover:scale-110 active:scale-90"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(u.id)}
                      className="text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md p-1.5 transition-all hover:scale-110 active:scale-90"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </Tr>
            ))
          )}
        </tbody>
      </Table>

      {modalOpen && (
        <UserFormModal
          user={editingUser}
          onClose={() => {
            setModalOpen(false);
            load();
          }}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
}
