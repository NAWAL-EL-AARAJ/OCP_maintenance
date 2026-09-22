import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ChatMessage from "./ChatMessage";

function renderWithRouter(ui) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe("ChatMessage", () => {
  it("affiche un message utilisateur aligné à droite, sans bouton feedback", () => {
    renderWithRouter(
      <ChatMessage message={{ id: "1", role: "user", content: "Bonjour" }} onFeedback={vi.fn()} />
    );
    expect(screen.getByText("Bonjour")).toBeInTheDocument();
    expect(screen.queryByLabelText(/Réponse utile/i)).not.toBeInTheDocument();
  });

  it("affiche l'indicateur 'Réflexion...' pendant le streaming sans contenu", () => {
    renderWithRouter(
      <ChatMessage message={{ id: "2", role: "assistant", content: "", toolCalls: [], pending: true }} onFeedback={vi.fn()} />
    );
    expect(screen.getByText(/Réflexion/i)).toBeInTheDocument();
  });

  it("affiche un indicateur d'appel d'outil en cours puis le résultat une fois terminé", () => {
    const { rerender } = renderWithRouter(
      <ChatMessage
        message={{
          id: "3", role: "assistant", content: "", pending: true,
          toolCalls: [{ name: "list_machines", args: {}, status: "running" }],
        }}
        onFeedback={vi.fn()}
      />
    );
    expect(screen.getByText(/Consultation des machines.../i)).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <ChatMessage
          message={{
            id: "3", role: "assistant", content: "Voici les machines.", pending: false,
            toolCalls: [{
              name: "list_machines", args: {}, status: "done", success: true,
              result: { machines: [{ id: 1, nom: "Dragline D1", numero: "DL-001", site: "Khouribga", etat: "Critique" }], total: 1 },
            }],
          }}
          onFeedback={vi.fn()}
        />
      </MemoryRouter>
    );
    expect(screen.getByText("Consultation des machines")).toBeInTheDocument();
    expect(screen.getByText("Dragline D1")).toBeInTheDocument();
    expect(screen.getByText("Voici les machines.")).toBeInTheDocument();
  });

  it("affiche le message d'erreur si présent", () => {
    renderWithRouter(
      <ChatMessage
        message={{ id: "4", role: "assistant", content: "", pending: false, toolCalls: [], error: { code: "quota", message: "Quota atteint." } }}
        onFeedback={vi.fn()}
      />
    );
    expect(screen.getByText("Quota atteint.")).toBeInTheDocument();
  });

  it("appelle onFeedback avec le bon id et 'up'/'down' au clic", () => {
    const onFeedback = vi.fn();
    renderWithRouter(
      <ChatMessage
        message={{ id: "5", role: "assistant", content: "Réponse finale.", pending: false, toolCalls: [] }}
        onFeedback={onFeedback}
      />
    );
    fireEvent.click(screen.getByLabelText("Réponse utile"));
    expect(onFeedback).toHaveBeenCalledWith("5", "up");

    fireEvent.click(screen.getByLabelText("Réponse pas utile"));
    expect(onFeedback).toHaveBeenCalledWith("5", "down");
  });

  it("n'affiche pas de carte pour un outil sans rendu dédié (simulate_prediction)", () => {
    renderWithRouter(
      <ChatMessage
        message={{
          id: "6", role: "assistant", content: "Simulation faite.", pending: false,
          toolCalls: [{ name: "simulate_prediction", args: {}, status: "done", success: true, result: { simulation: true } }],
        }}
        onFeedback={vi.fn()}
      />
    );
    expect(screen.getByText("Simulation en cours")).toBeInTheDocument();
    expect(screen.getByText("Simulation faite.")).toBeInTheDocument();
  });
});
