import { beforeEach, describe, expect, it, vi } from "vitest";

const { choisirStructureMock, redirectMock } = vi.hoisted(() => ({
  choisirStructureMock: vi.fn(),
  redirectMock: vi.fn(),
}));

vi.mock("@/lib/session", () => ({ choisirStructure: choisirStructureMock }));
vi.mock("next/navigation", () => ({ redirect: redirectMock }));

import { choisirStructureAction } from "./actions";

describe("choisirStructureAction", () => {
  beforeEach(() => vi.clearAllMocks());

  it("pose la structure choisie et redirige vers /", async () => {
    const donnees = new FormData();
    donnees.set("structure_id", "structure-1");

    await choisirStructureAction(donnees);

    expect(choisirStructureMock).toHaveBeenCalledWith("structure-1");
    expect(redirectMock).toHaveBeenCalledWith("/");
  });

  it("ne fait rien sans structure_id", async () => {
    await choisirStructureAction(new FormData());

    expect(choisirStructureMock).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });
});
