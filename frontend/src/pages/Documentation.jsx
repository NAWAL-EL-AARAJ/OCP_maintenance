import { useState, useEffect } from "react";
import { Plus, Pencil, Trash2, BookOpen } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import DocumentationFormModal from "../components/DocumentationFormModal";
import {
  getDocumentationList,
  createDocumentation,
  updateDocumentation,
  deleteDocumentation,
} from "../services/documentationService";

export default function Documentation() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      setDocs(await getDocumentationList());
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
    setEditingDoc(null);
    setModalOpen(true);
  };

  const handleEdit = (doc) => {
    setEditingDoc(doc);
    setModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!confirm("Supprimer cette rubrique ?")) return;
    await deleteDocumentation(id);
    load();
  };

  const handleSubmit = async (formData) => {
    if (editingDoc) {
      await updateDocumentation(editingDoc.id, formData);
    } else {
      await createDocumentation(formData);
    }
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Documentation</h1>
          <p className="text-gray-500 mt-1">Processus d'extraction du phosphate</p>
        </div>
        {isAdmin && (
          <button
            onClick={handleCreate}
            className="flex items-center gap-2 bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded-lg text-sm font-medium"
          >
            <Plus size={18} />
            Nouvelle rubrique
          </button>
        )}
      </div>

      {loading ? (
        <p className="text-gray-400">Chargement...</p>
      ) : docs.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-400">
          Aucune rubrique disponible
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {docs.map((doc) => (
            <div key={doc.id} className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <BookOpen size={18} className="text-green-700" />
                  <h3 className="font-semibold text-gray-800">{doc.titre}</h3>
                </div>
                {isAdmin && (
                  <div className="flex gap-2">
                    <button onClick={() => handleEdit(doc)} className="text-gray-400 hover:text-green-700">
                      <Pencil size={15} />
                    </button>
                    <button onClick={() => handleDelete(doc.id)} className="text-gray-400 hover:text-red-600">
                      <Trash2 size={15} />
                    </button>
                  </div>
                )}
              </div>
              <p className="text-sm text-gray-600 mb-3">{doc.description}</p>
              {doc.machines_utilisees && (
                <p className="text-xs text-gray-500 mb-1">
                  <span className="font-medium">Machines :</span> {doc.machines_utilisees}
                </p>
              )}
              {doc.recommandations && (
                <p className="text-xs text-gray-500">
                  <span className="font-medium">Recommandations :</span> {doc.recommandations}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <DocumentationFormModal
          doc={editingDoc}
          onClose={() => setModalOpen(false)}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
}