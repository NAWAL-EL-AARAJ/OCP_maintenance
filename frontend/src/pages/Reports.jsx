import { useState, useEffect } from "react";
import { Download, FileText } from "lucide-react";
import { getReports, downloadReport } from "../services/reportService";

export default function Reports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);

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

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Rapports</h1>
        <p className="text-gray-500 mt-1">Rapports PDF générés après chaque prédiction</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Rapport</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Date de génération</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={3} className="text-center py-8 text-gray-400">Chargement...</td>
              </tr>
            ) : reports.length === 0 ? (
              <tr>
                <td colSpan={3} className="text-center py-8 text-gray-400">Aucun rapport disponible</td>
              </tr>
            ) : (
              reports.map((r) => (
                <tr key={r.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 text-gray-800 font-medium">
                      <FileText size={16} className="text-green-700" />
                      Rapport #{r.id} — Prédiction #{r.prediction_id}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {new Date(r.created_at).toLocaleString("fr-FR")}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleDownload(r.id)}
                      disabled={downloadingId === r.id}
                      className="inline-flex items-center gap-2 text-green-700 hover:text-green-800 font-medium disabled:opacity-50"
                    >
                      <Download size={16} />
                      {downloadingId === r.id ? "Téléchargement..." : "Télécharger"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}