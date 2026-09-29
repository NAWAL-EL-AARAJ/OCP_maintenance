import { describe, it, expect } from "vitest";
import { buildTaskPrefill, peutCreerTache } from "./taskPrefill";

const base = {
  id: 42,
  machine_id: 3,
  temperature: 88.5,
  vibration: 4.7,
  pression: 1.4,
  probabilite: 0.694,
  recommandations: "Intervention urgente requise.",
};
const maintenant = new Date(2026, 8, 28, 10, 0); // 28 septembre 2026

describe("buildTaskPrefill", () => {
  it("prérempli une tâche haute priorité sous 24 h pour une prédiction Critique", () => {
    const f = buildTaskPrefill({ ...base, etat: "Critique" }, maintenant);
    expect(f).toMatchObject({ machine_id: "3", prediction_id: 42, priorite: "haute", due_date: "2026-09-29" });
    expect(f.description).toContain("prédiction #42 (Critique, confiance 69 %)");
    expect(f.description).toContain("Intervention urgente requise.");
  });

  it("prérempli une tâche normale sous 7 jours pour une prédiction Surveillance", () => {
    const f = buildTaskPrefill({ ...base, etat: "Surveillance" }, maintenant);
    expect(f).toMatchObject({ priorite: "normale", due_date: "2026-10-05" });
  });
});

describe("peutCreerTache", () => {
  it("n'affiche le bouton que hors Bon état et pour les rôles autorisés", () => {
    expect(peutCreerTache({ etat: "Critique" }, "maintenance")).toBe(true);
    expect(peutCreerTache({ etat: "Surveillance" }, "admin")).toBe(true);
    expect(peutCreerTache({ etat: "Bon état" }, "admin")).toBe(false);
    expect(peutCreerTache({ etat: "Critique" }, "lecteur")).toBe(false);
    expect(peutCreerTache(null, "admin")).toBe(false);
  });
});
