import { beforeEach, describe, expect, it, vi } from "vitest";

const { apiFetchMock, revalidatePathMock } = vi.hoisted(() => ({
  apiFetchMock: vi.fn(),
  revalidatePathMock: vi.fn(),
}));

vi.mock("@/lib/api", () => ({ apiFetch: apiFetchMock }));
vi.mock("@/lib/session", () => ({ jetonAcces: vi.fn(() => "jeton"), structureCourante: vi.fn(() => "structure-1") }));
vi.mock("next/cache", () => ({ revalidatePath: revalidatePathMock }));

import { participerAction } from "./actions";

describe("participerAction", () => {
  beforeEach(() => vi.clearAllMocks());

  it("met à jour la participation et revalide l'agenda", async () => {
    const donnees = new FormData();
    donnees.set("evenement_id", "e1");
    donnees.set("statut", "inscrit");

    await participerAction(donnees);

    expect(apiFetchMock).toHaveBeenCalledWith("/evenements/e1/participation", {
      methode: "PUT",
      corps: { statut: "inscrit" },
      jeton: "jeton",
      structureId: "structure-1",
    });
    expect(revalidatePathMock).toHaveBeenCalledWith("/agenda");
    expect(revalidatePathMock).toHaveBeenCalledWith("/m/agenda");
  });

  it("ne fait rien sans evenement_id", async () => {
    const donnees = new FormData();
    donnees.set("statut", "inscrit");

    await participerAction(donnees);

    expect(apiFetchMock).not.toHaveBeenCalled();
  });
});
