import { useState, useEffect } from "react";
import { Plus, Trash2, ClipboardList } from "lucide-react";
import { getTasks, createTask, updateTask, deleteTask } from "../services/taskService";
import { getMachines } from "../services/machineService";
import { useAuth } from "../context/AuthContext";
import PageHeader from "../components/ui/PageHeader";
import Table, { Th, Tr } from "../components/ui/Table";
import { TableSkeleton } from "../components/ui/Skeleton";
import EmptyState from "../components/ui/EmptyState";
import Modal from "../components/ui/Modal";
import { Field, Select, Textarea, Input } from "../components/ui/Field";
import Button from "../components/ui/Button";

const PRIORITE_STYLES = {
  basse: "bg-gray-100 text-gray-600",
  normale: "bg-blue-50 text-blue-700",
  haute: "bg-red-50 text-red-700",
};

const STATUT_OPTIONS = ["à faire", "en cours", "terminée"];

export default function Tasks() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [tasks, setTasks] = useState([]);
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ machine_id: "", description: "", priorite: "normale", due_date: "" });
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    getTasks().then(setTasks).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    getMachines().then(setMachines).catch(console.error);
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createTask({ ...form, machine_id: Number(form.machine_id), due_date: form.due_date || null });
      setShowForm(false);
      setForm({ machine_id: "", description: "", priorite: "normale", due_date: "" });
      load();
    } catch (err) {
      alert(err.response?.data?.detail || "Erreur lors de la création");
    } finally {
      setSaving(false);
    }
  };

  const handleStatutChange = async (task, statut) => {
    await updateTask(task.id, { statut });
    load();
  };

  const handleDelete = async (id) => {
    if (!confirm("Supprimer cette tâche ?")) return;
    await deleteTask(id);
    load();
  };

  return (
    <div>
      <PageHeader title="Tâches de maintenance" subtitle="Suivi des interventions à réaliser sur le parc">
        <Button icon={Plus} onClick={() => setShowForm(true)}>
          Nouvelle tâche
        </Button>
      </PageHeader>

      <Table>
        <thead className="bg-gray-50/80 border-b border-gray-200">
          <tr>
            <Th>Machine</Th>
            <Th>Description</Th>
            <Th>Priorité</Th>
            <Th>Échéance</Th>
            <Th>Statut</Th>
            <Th>Créée par</Th>
            <Th className="text-right">Actions</Th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <TableSkeleton rows={4} cols={7} />
          ) : tasks.length === 0 ? (
            <tr>
              <td colSpan={7}>
                <EmptyState icon={ClipboardList} title="Aucune tâche pour le moment" />
              </td>
            </tr>
          ) : (
            tasks.map((t, i) => (
              <Tr key={t.id} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                <td className="px-4 py-3 font-medium text-gray-800">{t.machine_nom} <span className="text-gray-400 font-normal">({t.machine_numero})</span></td>
                <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{t.description}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${PRIORITE_STYLES[t.priorite]}`}>{t.priorite}</span>
                </td>
                <td className="px-4 py-3 text-gray-600">{t.due_date ? new Date(t.due_date).toLocaleDateString("fr-FR") : "—"}</td>
                <td className="px-4 py-3">
                  <select
                    value={t.statut}
                    onChange={(e) => handleStatutChange(t, e.target.value)}
                    className="text-xs border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                  >
                    {STATUT_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3 text-gray-500">{t.created_by_nom}</td>
                <td className="px-4 py-3 text-right">
                  {isAdmin && (
                    <button
                      onClick={() => handleDelete(t.id)}
                      title="Supprimer"
                      className="text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md p-1.5 transition-all hover:scale-110 active:scale-90"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </td>
              </Tr>
            ))
          )}
        </tbody>
      </Table>

      {showForm && (
        <Modal title="Nouvelle tâche" onClose={() => setShowForm(false)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <Field label="Machine">
              <Select required value={form.machine_id} onChange={(e) => setForm({ ...form, machine_id: e.target.value })}>
                <option value="">Sélectionner une machine</option>
                {machines.map((m) => (
                  <option key={m.id} value={m.id}>{m.nom} ({m.numero})</option>
                ))}
              </Select>
            </Field>
            <Field label="Description">
              <Textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Priorité">
                <Select value={form.priorite} onChange={(e) => setForm({ ...form, priorite: e.target.value })}>
                  <option value="basse">Basse</option>
                  <option value="normale">Normale</option>
                  <option value="haute">Haute</option>
                </Select>
              </Field>
              <Field label="Échéance (optionnel)">
                <Input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
              </Field>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>Annuler</Button>
              <Button type="submit" loading={saving}>Créer</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
