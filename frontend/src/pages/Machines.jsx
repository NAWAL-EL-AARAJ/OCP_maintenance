import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus, Pencil, Trash2, Cog, Info } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import EtatBadge from "../components/EtatBadge";
import MachineFormModal from "../components/MachineFormModal";
import MachineDetailsModal from "../components/MachineDetailsModal";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import { Select } from "../components/ui/Field";
import Table, { Th, Tr } from "../components/ui/Table";
import { TableSkeleton } from "../components/ui/Skeleton";
import EmptyState from "../components/ui/EmptyState";
import {
  getMachines,
  createMachine,
  updateMachine,
  deleteMachine,
} from "../services/machineService";

export default function Machines() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [searchParams] = useSearchParams();
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [etatFilter, setEtatFilter] = useState(searchParams.get("etat") || "");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMachine, setEditingMachine] = useState(null);
  const [detailsMachine, setDetailsMachine] = useState(null);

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
      <PageHeader
        title="Machines"
        subtitle="Gestion du parc machines OCP"
        action={
          isAdmin && (
            <Button icon={Plus} onClick={handleCreate}>
              Nouvelle machine
            </Button>
          )
        }
      />

      <div className="mb-4 flex gap-3">
        <Select
          value={etatFilter}
          onChange={(e) => setEtatFilter(e.target.value)}
          className="w-auto text-sm"
        >
          <option value="">Tous les états</option>
          <option value="Bon état">Bon état</option>
          <option value="Surveillance">Surveillance</option>
          <option value="Critique">Critique</option>
        </Select>
      </div>

      <Table>
        <thead className="bg-gray-50/80 border-b border-gray-200">
          <tr>
            <Th>Nom</Th>
            <Th>Type</Th>
            <Th>Numéro</Th>
            <Th>Site</Th>
            <Th>État</Th>
            <Th className="text-right">Actions</Th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <TableSkeleton rows={5} cols={6} />
          ) : machines.length === 0 ? (
            <tr>
              <td colSpan={6}>
                <EmptyState icon={Cog} title="Aucune machine trouvée" />
              </td>
            </tr>
          ) : (
            machines.map((m, i) => (
              <Tr key={m.id} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                <td className="px-4 py-3 font-medium text-gray-800">{m.nom}</td>
                <td className="px-4 py-3 text-gray-600">{m.type}</td>
                <td className="px-4 py-3 text-gray-600">{m.numero}</td>
                <td className="px-4 py-3 text-gray-600">{m.site}</td>
                <td className="px-4 py-3">
                  <EtatBadge etat={m.etat} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <button
                      onClick={() => setDetailsMachine(m)}
                      title="Voir les détails"
                      className="text-gray-400 hover:text-brand-700 hover:bg-brand-50 rounded-md p-1.5 transition-all hover:scale-110 active:scale-90"
                    >
                      <Info size={16} />
                    </button>
                    {isAdmin && (
                      <>
                        <button
                          onClick={() => handleEdit(m)}
                          title="Modifier"
                          className="text-gray-400 hover:text-brand-700 hover:bg-brand-50 rounded-md p-1.5 transition-all hover:scale-110 active:scale-90"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(m.id)}
                          title="Supprimer"
                          className="text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md p-1.5 transition-all hover:scale-110 active:scale-90"
                        >
                          <Trash2 size={16} />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </Tr>
            ))
          )}
        </tbody>
      </Table>

      {modalOpen && (
        <MachineFormModal
          machine={editingMachine}
          onClose={() => setModalOpen(false)}
          onSubmit={handleSubmit}
        />
      )}

      {detailsMachine && (
        <MachineDetailsModal machine={detailsMachine} onClose={() => setDetailsMachine(null)} />
      )}
    </div>
  );
}
