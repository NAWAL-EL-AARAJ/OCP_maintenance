import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Pagination from "./Pagination";

describe("Pagination", () => {
  it("affiche le total et la page courante, et navigue", async () => {
    const onChange = vi.fn();
    render(<Pagination page={2} pages={5} total={230} onChange={onChange} label="prédictions" />);

    expect(screen.getByText("230 prédictions")).toBeInTheDocument();
    expect(screen.getByText("Page 2 sur 5")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /Suivant/ }));
    await userEvent.click(screen.getByRole("button", { name: /Précédent/ }));
    expect(onChange.mock.calls).toEqual([[3], [1]]);
  });

  it("désactive les boutons aux extrémités", () => {
    render(<Pagination page={1} pages={1} total={3} onChange={() => {}} />);
    expect(screen.getByRole("button", { name: /Précédent/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Suivant/ })).toBeDisabled();
  });

  it("ne s'affiche pas sans résultat", () => {
    const { container } = render(<Pagination page={1} pages={1} total={0} onChange={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});
