import { useState, useEffect } from "react";
import Modal from "./ui/Modal";
import { Field, Input, Select } from "./ui/Field";
import Button from "./ui/Button";
import Alert from "./ui/Alert";

const EMPTY_FORM = {
  nom: "",
  type: "",
  numero: "",
  site: "",
  date_installation: "",
  etat: "Bon état",
};

export default function MachineFormModal({ machine, onClose, onSubmit }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (machine) {
      setForm({
        nom: machine.nom,
        type: machine.type,
        numero: machine.numero,
        site: machine.site,
        date_installation: machine.date_installation?.split("T")[0] || "",
        etat: machine.etat,
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [machine]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await onSubmit(form);
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || "Une erreur est survenue");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title={machine ? "Modifier la machine" : "Nouvelle machine"} onClose={onClose}>
      {error && <Alert type="error" className="mb-4">{error}</Alert>}

      <form onSubmit={handleSubmit} className="space-y-3">
        <Field label="Nom">
          <Input name="nom" value={form.nom} onChange={handleChange} required />
        </Field>

        <Field label="Type">
          <Input
            name="type"
            value={form.type}
            onChange={handleChange}
            placeholder="dragline, bulldozer, chargeuse..."
            required
          />
        </Field>

        <Field label="Numéro">
          <Input name="numero" value={form.numero} onChange={handleChange} required />
        </Field>

        <Field label="Site">
          <Input name="site" value={form.site} onChange={handleChange} required />
        </Field>

        <Field label="Date d'installation">
          <Input
            type="date"
            name="date_installation"
            value={form.date_installation}
            onChange={handleChange}
            required
          />
        </Field>

        <Field label="État">
          <Select name="etat" value={form.etat} onChange={handleChange}>
            <option value="Bon état">Bon état</option>
            <option value="Surveillance">Surveillance</option>
            <option value="Critique">Critique</option>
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
