import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/planning/disponibilites-actions", () => ({ definirDisponibiliteAction: vi.fn() }));

import { ChoixDispo } from "./ChoixDispo";

describe("ChoixDispo", () => {
  it("propose Oui, Peut-être, Non et marque le choix enregistré", () => {
    render(<ChoixDispo jour="2027-01-10" statut="peut_etre" libelle="dimanche 10 janvier" />);
    expect(screen.getByRole("group", { name: "Disponible dimanche 10 janvier ?" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Peut-être" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Oui" })).toHaveAttribute("aria-pressed", "false");
  });
});
