import "server-only";
import { cache } from "react";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

export type Compteurs = { notifications: number; messages: number };

/**
 * Pastilles de la navigation : notifications et messages non lus.
 * Une erreur (module Messagerie coupé, API indisponible) donne 0 : la page s'affiche quand même.
 */
export const compteurs = cache(async (): Promise<Compteurs> => {
  const options = { jeton: await jetonAcces(), structureId: await structureCourante() };
  const [notifications, messages] = await Promise.all([
    apiFetch<{ non_lues: number }>("/notifications/compte", options).then((r) => r.non_lues, () => 0),
    apiFetch<{ non_lus: number }>("/conversations/non-lus", options).then((r) => r.non_lus, () => 0),
  ]);
  return { notifications, messages };
});
