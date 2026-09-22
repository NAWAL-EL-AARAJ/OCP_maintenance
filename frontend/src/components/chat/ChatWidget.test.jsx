import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ChatWidget from "./ChatWidget";

const sendMessage = vi.fn();
const loadConversations = vi.fn();

vi.mock("../../context/AuthContext", () => ({
  useAuth: () => ({ user: { id: 1, role: "maintenance" } }),
}));

vi.mock("../../context/ChatPageContext", () => ({
  useChatPageContext: () => ({ pageContext: null }),
}));

vi.mock("../../hooks/useChatStream", () => ({
  useChatStream: () => ({
    messages: [],
    conversations: [],
    sending: false,
    sendMessage,
    stop: vi.fn(),
    startNewConversation: vi.fn(),
    loadConversations,
    openConversation: vi.fn(),
    removeConversation: vi.fn(),
    giveFeedback: vi.fn(),
  }),
}));

function renderWidget() {
  return render(
    <MemoryRouter>
      <ChatWidget />
    </MemoryRouter>
  );
}

beforeEach(() => {
  sendMessage.mockClear();
  loadConversations.mockClear();
});

describe("ChatWidget", () => {
  it("affiche le bouton flottant et ouvre le panneau au clic", () => {
    renderWidget();
    const toggle = screen.getByLabelText("Ouvrir l'assistant maintenance");
    expect(toggle).toBeInTheDocument();
    expect(screen.queryByText("Assistant Maintenance")).not.toBeInTheDocument();

    fireEvent.click(toggle);
    expect(screen.getByText("Assistant Maintenance")).toBeInTheDocument();
  });

  it("affiche les suggestions rapides quand la conversation est vide", () => {
    renderWidget();
    fireEvent.click(screen.getByLabelText("Ouvrir l'assistant maintenance"));
    expect(screen.getByText("Machines critiques")).toBeInTheDocument();
  });

  it("envoie le message tapé en appuyant sur Entrée", () => {
    renderWidget();
    fireEvent.click(screen.getByLabelText("Ouvrir l'assistant maintenance"));

    const textarea = screen.getByPlaceholderText("Écris ta question...");
    fireEvent.change(textarea, { target: { value: "Quel est l'état de la flotte ?" } });
    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: false });

    expect(sendMessage).toHaveBeenCalledWith("Quel est l'état de la flotte ?", null);
  });

  it("envoie le message au clic sur une suggestion rapide", () => {
    renderWidget();
    fireEvent.click(screen.getByLabelText("Ouvrir l'assistant maintenance"));
    fireEvent.click(screen.getByText("Résumé de la flotte"));
    expect(sendMessage).toHaveBeenCalledWith("Résumé de la flotte", null);
  });
});
