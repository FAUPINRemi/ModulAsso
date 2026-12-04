import "server-only";
import { cache } from "react";
import { apiFetch } from "@/lib/api";
import { jetonAcces } from "@/lib/session";

export type Moi = { id: string; prenom: string | null; nom: string | null; email: string; est_super_admin?: boolean };

/** GET /moi, un seul appel par requête même si plusieurs composants le demandent. */
export const lireMoi = cache(async (): Promise<Moi> => apiFetch<Moi>("/moi", { jeton: await jetonAcces() }));

export const nomAffiche = (m: Pick<Moi, "prenom" | "nom" | "email">) => [m.prenom, m.nom].filter(Boolean).join(" ") || m.email;
