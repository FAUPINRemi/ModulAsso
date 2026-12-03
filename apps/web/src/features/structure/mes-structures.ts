import "server-only";
import { cache } from "react";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

export type MaStructure = {
  id: string;
  nom: string;
  type: string;
  statut_structure: "en_attente" | "active" | "refusee" | "suspendue";
  role_code: string;
  statut_membre: "actif" | "suspendu";
};

/** GET /moi/structures : mes associations, ouvertes ou non. Un seul appel par requête (cache). */
export const mesStructures = cache(async (): Promise<MaStructure[]> => {
  const { structures } = await apiFetch<{ structures: MaStructure[] }>("/moi/structures", { jeton: await jetonAcces() });
  return structures;
});

export const estOuverte = (s: MaStructure) => s.statut_structure === "active" && s.statut_membre === "actif";

export const ROLES: Record<string, string> = { dirigeant: "Dirigeant", responsable: "Responsable", benevole: "Bénévole" };

/** Les assos ouvertes et celle en cours (cookie), pour les en-têtes et le changement d'asso. */
export async function assoCourante(): Promise<{ ouvertes: MaStructure[]; courante: MaStructure | undefined }> {
  const [structures, id] = await Promise.all([mesStructures(), structureCourante()]);
  const ouvertes = structures.filter(estOuverte);
  return { ouvertes, courante: ouvertes.find((s) => s.id === id) };
}

/** Deux initiales tirées des mots de plus de 3 lettres : « Club de rando des Coteaux » donne CR. */
export function initiales(nom: string): string {
  const mots = nom.split(/\s+/).filter((m) => m.length > 3);
  return (mots.length ? mots.slice(0, 2).map((m) => m[0]).join("") : nom.slice(0, 2)).toUpperCase();
}
