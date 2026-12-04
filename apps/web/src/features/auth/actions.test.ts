import { beforeEach, describe, expect, it, vi } from "vitest";

const { apiFetchMock, poserSessionMock, effacerSessionMock, jetonRafraichissementMock, redirectMock } = vi.hoisted(() => ({
  apiFetchMock: vi.fn(),
  poserSessionMock: vi.fn(),
  effacerSessionMock: vi.fn(),
  jetonRafraichissementMock: vi.fn(),
  redirectMock: vi.fn(),
}));

vi.mock("@/lib/api", () => ({
  apiFetch: apiFetchMock,
  ApiError: class ApiError extends Error {
    constructor(public readonly statut: number, message: string) {
      super(message);
    }
  },
}));
vi.mock("@/lib/session", () => ({
  poserSession: poserSessionMock,
  effacerSession: effacerSessionMock,
  jetonRafraichissement: jetonRafraichissementMock,
}));
vi.mock("next/navigation", () => ({ redirect: redirectMock }));
vi.mock("@/features/invitations/attente", () => ({ suiteApresConnexion: async () => "/" }));

import { ApiError } from "@/lib/api";
import { connecterAction, deconnecterAction } from "./actions";

const formulaire = (champs: Record<string, string>) => {
  const donnees = new FormData();
  for (const [cle, valeur] of Object.entries(champs)) donnees.set(cle, valeur);
  return donnees;
};

describe("connecterAction", () => {
  beforeEach(() => vi.clearAllMocks());

  it("refuse les champs manquants sans appeler l'API", async () => {
    const etat = await connecterAction({}, formulaire({ email: "" }));
    expect(etat.erreur).toBeDefined();
    expect(apiFetchMock).not.toHaveBeenCalled();
  });

  it("pose la session et redirige vers / en cas de succès", async () => {
    apiFetchMock.mockResolvedValue({ access_token: "a", refresh_token: "r", expires_in: 900 });

    await connecterAction({}, formulaire({ email: "b@alveo.local", mot_de_passe: "Secret123!" }));

    expect(poserSessionMock).toHaveBeenCalledWith("a", "r", 900);
    expect(redirectMock).toHaveBeenCalledWith("/");
  });

  it("renvoie un message dédié sur identifiants invalides (401)", async () => {
    apiFetchMock.mockRejectedValue(new ApiError(401, "Identifiants invalides."));

    const etat = await connecterAction({}, formulaire({ email: "b@alveo.local", mot_de_passe: "faux" }));

    expect(etat.erreur).toBe("Email ou mot de passe incorrect.");
    expect(redirectMock).not.toHaveBeenCalled();
  });
});

describe("deconnecterAction", () => {
  beforeEach(() => vi.clearAllMocks());

  it("révoque le jeton, efface la session et redirige vers /connexion", async () => {
    jetonRafraichissementMock.mockResolvedValue("r");
    apiFetchMock.mockResolvedValue(undefined);

    await deconnecterAction();

    expect(apiFetchMock).toHaveBeenCalledWith("/auth/deconnexion", { methode: "POST", corps: { refresh_token: "r" } });
    expect(effacerSessionMock).toHaveBeenCalled();
    expect(redirectMock).toHaveBeenCalledWith("/connexion");
  });
});
