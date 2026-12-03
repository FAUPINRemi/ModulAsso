import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

export type ModuleApi = { code: string; nom: string; actif: boolean };

/** Tous les modules connus de l'API, actifs ou non, pour la structure courante. Un appel par requête. */
export const listeModules = cache(async (): Promise<ModuleApi[]> =>
  apiFetch<ModuleApi[]>("/modules", {
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  }),
);

/** Code du module vers son état (actif ou coupé). */
export async function etatModules(): Promise<Map<string, boolean>> {
  return new Map((await listeModules()).map((m) => [m.code, m.actif]));
}

/**
 * Une entrée de menu reste visible si elle ne dépend d'aucun module, si le module est actif,
 * ou si l'API ne connaît pas encore ce module (écran prévu, pas encore codé).
 */
export const moduleVisible = (etat: Map<string, boolean>, code?: string) => !code || !etat.has(code) || etat.get(code) === true;

/** Codes des modules actifs pour la structure courante. */
export async function modulesActifs(): Promise<Set<string>> {
  return new Set((await listeModules()).filter((m) => m.actif).map((m) => m.code));
}

/** 404 si le module n'est pas actif pour la structure courante. */
export async function exigerModule(code: string): Promise<void> {
  if (!(await modulesActifs()).has(code)) {
    notFound();
  }
}
