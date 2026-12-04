import "server-only";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

export type Evenement = {
  id: string;
  titre: string;
  debut: string;
  fin: string;
  lieu_nom: string | null;
  inscrits: number | string;
  nb_personnes?: number | null;
  ma_participation: "inscrit" | "desiste" | "present" | string | null;
};
export type Tache = { id: string; titre: string; echeance_le: string | null; faite_le: string | null; a_moi: boolean };
export type Conversation = { id: string; nom: string | null; dernier_message: string | null; dernier_message_le: string | null };
export type Article = { id: string; nom: string; seuil_alerte: string | null; quantite: string };

async function lire<T>(chemin: string): Promise<T> {
  return apiFetch<T>(chemin, { jeton: await jetonAcces(), structureId: await structureCourante() });
}

export const evenementsEntre = (du: string, au: string) =>
  lire<Evenement[]>(`/evenements?du=${encodeURIComponent(du)}&au=${encodeURIComponent(au)}`);
export const taches = () => lire<Tache[]>("/taches");
export const conversations = () => lire<Conversation[]>("/conversations");
export const articles = () => lire<Article[]>("/articles");

export const jeSuisInscrit = (e: Evenement) => e.ma_participation === "inscrit" || e.ma_participation === "present";
export const enAlerte = (a: Article) => a.seuil_alerte !== null && Number(a.quantite) <= Number(a.seuil_alerte);

// Les heures s'affichent à l'heure de Paris, quel que soit le fuseau du serveur.
const PARIS = "Europe/Paris";
const format = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("fr-FR", { timeZone: PARIS, ...opts });

/** "AAAA-MM-JJ" du jour, à Paris. */
export const jourParis = (iso: string | Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: PARIS }).format(typeof iso === "string" ? new Date(iso) : iso);
export const jourCourt = (iso: string) => format({ weekday: "short" }).format(new Date(iso)).replace(".", "").toUpperCase();
export const jourLong = (iso: string) => {
  const t = format({ weekday: "long" }).format(new Date(iso));
  return t.charAt(0).toUpperCase() + t.slice(1);
};
export const numeroJour = (iso: string) => format({ day: "numeric" }).format(new Date(iso));
const heure = (iso: string) => format({ hour: "numeric", minute: "2-digit" }).format(new Date(iso)).replace(":00", "").replace(":", "h");
export const plageHoraire = (e: Pick<Evenement, "debut" | "fin">) => `${heure(e.debut).replace(/^(\d+)$/, "$1h")} à ${heure(e.fin).replace(/^(\d+)$/, "$1h")}`;
export const heureMessage = (iso: string) =>
  jourParis(iso) === jourParis(new Date())
    ? format({ hour: "2-digit", minute: "2-digit" }).format(new Date(iso))
    : format({ day: "numeric", month: "short" }).format(new Date(iso));
export const dateCourte = (iso: string) => format({ weekday: "short", day: "numeric" }).format(new Date(iso)).replace(".", "");
