import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import DocSearchResults from "./DocSearchResults";

function renderWithRouter(ui) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe("DocSearchResults", () => {
  it("affiche un message neutre quand aucun résultat", () => {
    renderWithRouter(<DocSearchResults data={{ results: [] }} />);
    expect(screen.getByText(/Aucun passage pertinent/i)).toBeInTheDocument();
  });

  it("affiche la source et la section pour chaque résultat (citation obligatoire)", () => {
    renderWithRouter(
      <DocSearchResults
        data={{
          results: [
            { source: "PhosphateOverview.jsx", section: "1.2 Foration", extrait: "Les sondeuses forent des trous...", pertinence: 3.1 },
          ],
        }}
      />
    );
    expect(screen.getByText(/PhosphateOverview\.jsx/)).toBeInTheDocument();
    expect(screen.getByText(/1\.2 Foration/)).toBeInTheDocument();
    expect(screen.getByText(/Les sondeuses forent des trous/)).toBeInTheDocument();
  });
});
