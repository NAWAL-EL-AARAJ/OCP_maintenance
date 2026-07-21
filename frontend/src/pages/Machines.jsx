import { useState, useEffect } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import EtatBadge from "../components/EtatBadge";
import MachineFormModal from "../components/MachineFormModal";
import {
  getMachines,
  createMachine,
  updateMachine,
  deleteMachine,
} from "../services/machineService";

export default function Machines() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [etatFilter, setEtatFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMachine, setEditingMachine] = useState(null);

  const loadMachines = async () => {
    setLoading(true);
    try {
      const data = await getMachines(etatFilter ? { etat: etatFilter } : {});
      setMachines(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMachines();
  }, [etatFilter]);

  const handleCreate = () => {
    setEditingMachine(null);
    setModalOpen(true);
  };

  const handleEdit = (machine) => {
    setEditingMachine(machine);
    setModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!confirm("Supprimer cette machine ?")) return;
    try {
      await deleteMachine(id);
      loadMachines();
    } catch (err) {
      alert(err.response?.data?.detail || "Erreur lors de la suppression");
    }
  };

  const handleSubmit = async (formData) => {
    if (editingMachine) {
      await updateMachine(editingMachine.id, formData);
    } else {
      await createMachine(formData);
    }
    loadMachines();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Machines</h1>
          <p className="text-gray-500 mt-1">Gestion du parc machines OCP</p>
        </div>
        {isAdmin && (
          <button
            onClick={handleCreate}
            className="flex items-center gap-2 bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded-lg text-sm font-medium"
          >
            <Plus size={18} />
            Nouvelle machine
          </button>
        )}
      </div>

      <div className="mb-4 flex gap-3">
        <select
          value={etatFilter}
          onChange={(e) => setEtatFilter(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-700"
        >
          <option value="">Tous les états</option>
          <option value="Bon état">Bon état</option>
          <option value="Surveillance">Surveillance</option>
          <option value="Critique">Critique</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Nom</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Type</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Numéro</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Site</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">État</th>
              {isAdmin && <th className="text-right px-4 py-3 font-medium text-gray-600">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="text-center py-8 text-gray-400">
                  Chargement...
                </td>
              </tr>
            ) : machines.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-8 text-gray-400">
                  Aucune machine trouvée
                </td>
              </tr>
            ) : (
              machines.map((m) => (
                <tr key={m.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-800">{m.nom}</td>
                  <td className="px-4 py-3 text-gray-600">{m.type}</td>
                  <td className="px-4 py-3 text-gray-600">{m.numero}</td>
                  <td className="px-4 py-3 text-gray-600">{m.site}</td>
                  <td className="px-4 py-3">
                    <EtatBadge etat={m.etat} />
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => handleEdit(m)}
                          className="text-gray-400 hover:text-green-700"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(m.id)}
                          className="text-gray-400 hover:text-red-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <MachineFormModal
          machine={editingMachine}
          onClose={() => setModalOpen(false)}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
}