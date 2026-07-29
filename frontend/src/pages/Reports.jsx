import { useState, useEffect } from "react";
import { Download, FileText, Pencil, Trash2, Check, X } from "lucide-react";
import { getReports, downloadReport, renameReport, deleteReport } from "../services/reportService";
import { useAuth } from "../context/AuthContext";
import PageHeader from "../components/ui/PageHeader";
import Table, { Th, Tr } from "../components/ui/Table";
import { TableSkeleton } from "../components/ui/Skeleton";
import EmptyState from "../components/ui/EmptyState";

export default function Reports() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState("");

  useEffect(() => {
    getReports()
      .then(setReports)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleDownload = async (id) => {
    setDownloadingId(id);
    try {
      await downloadReport(id);
    } catch (err) {
      alert("Erreur lors du téléchargement");
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Supprimer ce rapport ?")) return;
    try {
      await deleteReport(id);
      setReports((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      alert(err.response?.data?.detail || "Erreur lors de la suppression");
    }
  };

  const defaultName = (r) => `Rapport #${r.id} — Prédiction #${r.prediction_id}`;

  const startEditing = (r) => {
    setEditingId(r.id);
    setEditValue(r.nom || defaultName(r));
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditValue("");
  };

  const saveEditing = async (id) => {
    const nom = editValue.trim();
    if (!nom) return;
    try {
      const updated = await renameReport(id, nom);
      setReports((prev) => prev.map((r) => (r.id === id ? updated : r)));
      cancelEditing();
    } catch (err) {
      alert(err.response?.data?.detail || "Erreur lors du renommage");
    }
  };

  return (
    <div>
      <PageHeader title="Rapports" subtitle="Rapports PDF générés après chaque prédiction" />

      <Table>
        <thead className="bg-gray-50/80 border-b border-gray-200">
          <tr>
            <Th>Rapport</Th>
            <Th>Date de génération</Th>
            <Th className="text-right">Actions</Th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <TableSkeleton rows={4} cols={3} />
          ) : reports.length === 0 ? (
            <tr>
              <td colSpan={3}>
                <EmptyState icon={FileText} title="Aucun rapport disponible" />
              </td>
            </tr>
          ) : (
            reports.map((r, i) => (
              <Tr key={r.id} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                <td className="px-4 py-3">
                  {editingId === r.id ? (
                    <div className="flex items-center gap-2 max-w-md">
                      <input
                        autoFocus
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveEditing(r.id);
                          if (e.key === "Escape") cancelEditing();
                        }}
                        className="w-full px-2 py-1.5 text-sm border border-brand-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                      />
                      <button
                        onClick={() => saveEditing(r.id)}
                        className="text-green-600 hover:bg-green-50 rounded-md p-1.5 transition-all hover:scale-110 active:scale-90"
                      >
                        <Check size={16} />
                      </button>
                      <button
                        onClick={cancelEditing}
                        className="text-gray-400 hover:bg-gray-100 rounded-md p-1.5 transition-all hover:scale-110 active:scale-90"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-gray-800 font-medium">
                      <FileText size={16} className="text-brand-700 shrink-0" />
                      <span>{r.nom || defaultName(r)}</span>
                    </div>
                  )}
                </td>
                <td className="px-4 py-3 text-gray-600">
                  {new Date(r.created_at).toLocaleString("fr-FR")}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end items-center gap-1">
                    {editingId !== r.id && (
                      <>
                        <button
                          onClick={() => startEditing(r)}
                          title="Renommer"
                          className="text-gray-400 hover:text-brand-700 hover:bg-brand-50 rounded-md p-1.5 transition-all hover:scale-110 active:scale-90"
                        >
                          <Pencil size={16} />
                        </button>
                        {isAdmin && (
                          <button
                            onClick={() => handleDelete(r.id)}
                            title="Supprimer"
                            className="text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md p-1.5 transition-all hover:scale-110 active:scale-90"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                        <button
                          onClick={() => handleDownload(r.id)}
                          disabled={downloadingId === r.id}
                          title="Télécharger"
                          className="inline-flex items-center gap-2 text-brand-700 hover:text-brand-800 hover:bg-brand-50 rounded-md px-2 py-1.5 font-medium text-sm disabled:opacity-50 transition-all"
                        >
                          <Download size={16} />
                          {downloadingId === r.id ? "..." : "Télécharger"}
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
    </div>
  );
}
