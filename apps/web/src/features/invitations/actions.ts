"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cheminInvitation, garderInvitation, invitationValide } from "@/features/invitations/attente";
import { ApiError, apiFetch } from "@/lib/api";
import { config } from "@/lib/config";
import { choisirStructure, jetonAcces, poserSession, structureCourante } from "@/lib/session";

const ROLES = ["benevole", "responsable", "dirigeant"];

export type EtatInvitation = { erreur?: string; lien?: string; email?: string };

/** Crée un lien d'invitation. L'API vérifie le rôle de la personne qui invite. */
export async function creerInvitationAction(_etat: EtatInvitation, donnees: FormData): Promise<EtatInvitation> {
  const email = String(donnees.get("email") ?? "").trim();
  const role = String(donnees.get("role_code") ?? "benevole");
  if (!ROLES.includes(role)) return { erreur: "Choisissez un rôle." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { erreur: "Cette adresse e-mail n'est pas valide." };

  const structureId = await structureCourante();
  try {
    const { jeton } = await apiFetch<{ jeton: string }>("/invitations", {
      methode: "POST",
      corps: { email: email || null, role_code: role },
      jeton: await jetonAcces(),
      structureId,
    });
    revalidatePath("/benevoles/inviter");
    revalidatePath("/m/benevoles/inviter");
    return { lien: `${config.publicUrl}${cheminInvitation(structureId ?? "", jeton)}`, email };
  } catch (erreur) {
    if (erreur instanceof ApiError && (erreur.statut === 400 || erreur.statut === 403)) return { erreur: erreur.message };
    return { erreur: "Création du lien impossible. Réessayez." };
  }
}

export async function supprimerInvitationAction(donnees: FormData): Promise<void> {
  const id = String(donnees.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  await apiFetch(`/invitations/${id}`, { methode: "DELETE", jeton: await jetonAcces(), structureId: await structureCourante() });
  revalidatePath("/benevoles/inviter");
  revalidatePath("/m/benevoles/inviter");
}

export type EtatRejoindre = { erreur?: string };

/** Rejoindre l'asso : connecté, avec son compte. Sinon un compte est créé avec le formulaire. */
export async function accepterInvitationAction(_etat: EtatRejoindre, donnees: FormData): Promise<EtatRejoindre> {
  const s = donnees.get("s");
  const t = donnees.get("t");
  if (!invitationValide(s, t)) return { erreur: "Ce lien d'invitation n'est pas valide." };

  const jeton = await jetonAcces();
  const corps: Record<string, string> = { structure_id: s, jeton: String(t) };
  if (!jeton) {
    corps.nom_complet = String(donnees.get("nom_complet") ?? "").trim();
    corps.email = String(donnees.get("email") ?? "").trim();
    corps.mot_de_passe = String(donnees.get("mot_de_passe") ?? "");
    if (corps.nom_complet.length < 2 || !corps.email) return { erreur: "Nom, e-mail et mot de passe requis." };
    if (corps.mot_de_passe.length < 10) return { erreur: "Mot de passe : 10 caractères minimum." };
  }

  try {
    const reponse = await apiFetch<{ structure_id: string; access_token?: string; refresh_token?: string; expires_in?: number }>(
      "/invitations/accepter",
      { methode: "POST", corps, jeton },
    );
    if (reponse.access_token && reponse.refresh_token && reponse.expires_in) {
      await poserSession(reponse.access_token, reponse.refresh_token, reponse.expires_in);
    }
    await choisirStructure(reponse.structure_id);
  } catch (erreur) {
    if (erreur instanceof ApiError && [400, 403, 404, 409].includes(erreur.statut)) return { erreur: erreur.message };
    if (erreur instanceof ApiError && erreur.statut === 401) return { erreur: "Session expirée. Reconnectez-vous puis rouvrez le lien." };
    return { erreur: "Impossible de rejoindre l'association. Réessayez." };
  }

  redirect("/");
}

/** « J'ai déjà un compte » : on garde le lien, puis on revient ici après la connexion. */
export async function seConnecterPourRejoindreAction(donnees: FormData): Promise<void> {
  const s = donnees.get("s");
  const t = donnees.get("t");
  if (invitationValide(s, t)) await garderInvitation(s, String(t));
  redirect("/connexion");
}
