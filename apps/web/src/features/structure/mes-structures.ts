import "server-only";
import { apiFetch } from "@/lib/api";
import { jetonAcces } from "@/lib/session";

export type MaStructure = {
  id: string;
  nom: string;
  type: string;
  statut_structure: "en_attente" | "active" | "refusee" | "suspendue";
  role_code: string;
  statut_membre: "actif" | "suspendu";
};

/** GET /moi/structures : mes associations, ouvertes ou non. */
export async function mesStructures(): Promise<MaStructure[]> {
  const { structures } = await apiFetch<{ structures: MaStructure[] }>("/moi/structures", { jeton: await jetonAcces() });
  return structures;
}

export const estOuverte = (s: MaStructure) => s.statut_structure === "active" && s.statut_membre === "actif";
