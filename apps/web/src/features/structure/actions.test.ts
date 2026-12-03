import { beforeEach, describe, expect, it, vi } from "vitest";

const { choisirStructureMock, redirectMock } = vi.hoisted(() => ({
  choisirStructureMock: vi.fn(),
  redirectMock: vi.fn(),
}));

vi.mock("@/lib/session", () => ({ choisirStructure: choisirStructureMock }));
vi.mock("next/navigation", () => ({ redirect: redirectMock }));

import { choisirStructureAction } from "./actions";

const ID = "6f1c2b3a-1d2e-4f5a-8b9c-0d1e2f3a4b5c";

describe("choisirStructureAction", () => {
  beforeEach(() => vi.clearAllMocks());

  it("pose la structure et ouvre l'accueil bureau", async () => {
    const donnees = new FormData();
    donnees.set("structure_id", ID);

    await choisirStructureAction(donnees);

    expect(choisirStructureMock).toHaveBeenCalledWith(ID);
    expect(redirectMock).toHaveBeenCalledWith("/tableau-de-bord");
  });

  it("ouvre l'accueil mobile depuis la vue téléphone", async () => {
    const donnees = new FormData();
    donnees.set("structure_id", ID);
    donnees.set("vue", "mobile");

    await choisirStructureAction(donnees);

    expect(redirectMock).toHaveBeenCalledWith("/m");
  });

  it("ne fait rien sans structure_id valide", async () => {
    const donnees = new FormData();
    donnees.set("structure_id", "pas-un-uuid");
    await choisirStructureAction(donnees);
    await choisirStructureAction(new FormData());

    expect(choisirStructureMock).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });
});
