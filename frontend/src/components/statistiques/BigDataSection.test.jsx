import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import BigDataSection from "./BigDataSection";
import { getBigDataSummary } from "../../services/statisticsService";

vi.mock("../../services/statisticsService", () => ({ getBigDataSummary: vi.fn() }));

const SUMMARY = {
  available: true,
  generated_at: "2026-09-29T00:35:11+00:00",
  total_predictions: 4588,
  repartition_etats: { "Bon état": 4345, Surveillance: 40, Critique: 203 },
  total_transitions_critique: 186,
  machine_plus_a_risque: { machine_id: 1, score_risque: 0.0719, machine_nom: "Dragline D1" },
  machine_stats: [
    {
      machine_id: 1, machine_nom: "Dragline D1", nb_predictions: 1149, nb_bon: 1080, nb_surveillance: 11,
      nb_critique: 58, pct_critique: 5.05, pct_surveillance: 0.96, avg_temperature: 63.14, max_temperature: 94.38,
      avg_vibration: 1.168, max_vibration: 5.97, avg_pression: 2.679, avg_probabilite: 0.793,
      dernier_etat: "Bon état", dernier_timestamp: "2026-09-29T00:33:56",
    },
  ],
};

describe("BigDataSection", () => {
  // Accolades obligatoires : une fonction renvoyée par beforeEach serait exécutée
  // par Vitest comme nettoyage après chaque test (et rappellerait le mock).
  beforeEach(() => {
    vi.mocked(getBigDataSummary).mockReset();
  });

  it("affiche les indicateurs, la répartition et le détail par machine", async () => {
    vi.mocked(getBigDataSummary).mockResolvedValue(SUMMARY);
    render(<BigDataSection />);

    expect(await screen.findByText("Mesures analysées")).toBeInTheDocument();
    // toLocaleString("fr-FR") sépare les milliers par une espace insécable fine
    expect(screen.getByText(/^4\s588$/)).toBeInTheDocument();
    expect(screen.getByText("186")).toBeInTheDocument();
    expect(screen.getByText("Score de risque 0.0719")).toBeInTheDocument();
    expect(screen.getAllByText("Dragline D1").length).toBeGreaterThanOrEqual(2); // indicateur + tableau
    expect(screen.getByText("(4.4 %)")).toBeInTheDocument(); // 203 / 4588 Critique
    expect(screen.getByText("63.14 / 94.38 °C")).toBeInTheDocument();
  });

  it("affiche le message du backend quand la synthèse n'existe pas encore", async () => {
    vi.mocked(getBigDataSummary).mockResolvedValue({
      available: false,
      message: "Aucune synthèse Big Data disponible pour le moment.",
    });
    render(<BigDataSection />);
    expect(await screen.findByText("Aucune synthèse Big Data disponible pour le moment.")).toBeInTheDocument();
  });

  it("affiche un message générique si l'appel échoue", async () => {
    vi.mocked(getBigDataSummary).mockRejectedValue(new Error("403"));
    render(<BigDataSection />);
    expect(await screen.findByText(/Impossible de charger la synthèse Big Data/)).toBeInTheDocument();
  });
});
