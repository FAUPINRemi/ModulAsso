"use server";

import { redirect } from "next/navigation";
import { suiteApresConnexion } from "@/features/invitations/attente";
import { ApiError, apiFetch } from "@/lib/api";
import { effacerSession, jetonRafraichissement, poserSession } from "@/lib/session";

type JetonsReponse = { access_token: string; refresh_token: string; expires_in: number };

export type EtatConnexion = { erreur?: string };

export async function connecterAction(_etat: EtatConnexion, donnees: FormData): Promise<EtatConnexion> {
  const email = String(donnees.get("email") ?? "");
  const motDePasse = String(donnees.get("mot_de_passe") ?? "");
  if (!email || !motDePasse) {
    return { erreur: "Email et mot de passe requis." };
  }

  try {
    const jetons = await apiFetch<JetonsReponse>("/auth/connexion", {
      methode: "POST",
      corps: { email, mot_de_passe: motDePasse },
    });
    await poserSession(jetons.access_token, jetons.refresh_token, jetons.expires_in);
  } catch (erreur) {
    if (erreur instanceof ApiError && erreur.statut === 401) {
      return { erreur: "Email ou mot de passe incorrect." };
    }
    return { erreur: "Connexion impossible. Réessaie." };
  }

  redirect(await suiteApresConnexion());
}

export async function deconnecterAction(): Promise<void> {
  const refresh = await jetonRafraichissement();
  if (refresh) {
    await apiFetch("/auth/deconnexion", { methode: "POST", corps: { refresh_token: refresh } }).catch(() => {});
  }
  await effacerSession();
  redirect("/connexion");
}
