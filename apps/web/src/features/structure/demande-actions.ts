"use server";

import { ApiError, apiFetch } from "@/lib/api";
import { jetonAcces, poserSession } from "@/lib/session";

const TYPES = ["association", "club", "collectif", "autre"] as const;

type Reponse = { structure_id: string; access_token?: string; refresh_token?: string; expires_in?: number };

export type EtatDemande = { erreur?: string; envoyee?: boolean };

/** "Créer mon association" : connecté, on garde le compte ; sinon l'API en crée un. */
export async function demanderStructureAction(_etat: EtatDemande, donnees: FormData): Promise<EtatDemande> {
  const champ = (nom: string) => String(donnees.get(nom) ?? "").trim();
  const nom = champ("nom");
  const type = champ("type");
  if (nom.length < 2) return { erreur: "Le nom de l'association est requis." };
  if (!TYPES.includes(type as (typeof TYPES)[number])) return { erreur: "Choisissez un type." };

  const jeton = await jetonAcces();
  const corps: Record<string, string> = { nom, type, identifiant_officiel: champ("identifiant_officiel") };
  if (!jeton) {
    corps.nom_complet = champ("nom_complet");
    corps.email = champ("email");
    corps.mot_de_passe = String(donnees.get("mot_de_passe") ?? "");
    if (corps.nom_complet.length < 2 || !corps.email) return { erreur: "Nom, e-mail et mot de passe requis." };
    if (corps.mot_de_passe.length < 10) return { erreur: "Mot de passe : 10 caractères minimum." };
  }

  try {
    const reponse = await apiFetch<Reponse>("/demandes-structure", { methode: "POST", corps, jeton });
    if (reponse.access_token && reponse.refresh_token && reponse.expires_in) {
      await poserSession(reponse.access_token, reponse.refresh_token, reponse.expires_in);
    }
  } catch (erreur) {
    if (erreur instanceof ApiError && (erreur.statut === 400 || erreur.statut === 409)) {
      return { erreur: erreur.message };
    }
    if (erreur instanceof ApiError && erreur.statut === 401) {
      return { erreur: "Session expirée. Reconnectez-vous puis recommencez." };
    }
    return { erreur: "Envoi impossible. Réessayez." };
  }

  return { envoyee: true };
}
