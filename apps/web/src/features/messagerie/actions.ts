"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";
import type { Message } from "./types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const options = async () => ({ jeton: await jetonAcces(), structureId: await structureCourante() });
const base = (donnees: FormData) => (donnees.get("vue") === "mobile" ? "/m/messagerie" : "/messagerie");

function revalider() {
  revalidatePath("/messagerie", "layout");
  revalidatePath("/m/messagerie", "layout");
}

export type EtatNouvelle = { erreur?: string };

/** Nouvelle conversation : un nom, puis toute l'asso ou des membres choisis. */
export async function creerConversationAction(_: EtatNouvelle, donnees: FormData): Promise<EtatNouvelle> {
  const nom = String(donnees.get("nom") ?? "").trim();
  const touteAsso = donnees.get("toute_asso") === "oui";
  const participantIds = donnees.getAll("participant_ids").map(String).filter((i) => UUID.test(i));

  if (nom.length < 2 || nom.length > 150) return { erreur: "Donnez un nom à la conversation (2 caractères au moins)." };
  if (!touteAsso && participantIds.length === 0) return { erreur: "Choisissez au moins une personne, ou toute l'asso." };

  let id: string;
  try {
    ({ id } = await apiFetch<{ id: string }>("/conversations", {
      methode: "POST",
      corps: touteAsso ? { nom, toute_asso: true } : { nom, participant_ids: participantIds },
      ...(await options()),
    }));
  } catch (erreur) {
    if (erreur instanceof ApiError && erreur.statut < 500) return { erreur: "La conversation n'a pas pu être créée. Vérifiez les personnes choisies." };
    throw erreur;
  }

  revalider();
  redirect(`${base(donnees)}/${id}`);
}

/** Envoi depuis le fil (appelée par le client) : renvoie le message pour l'afficher tout de suite. */
export async function envoyerMessageAction(conversationId: string, contenu: string): Promise<Message | { erreur: string }> {
  const texte = contenu.trim();
  if (!UUID.test(conversationId) || texte === "") return { erreur: "Message vide." };
  if (texte.length > 4000) return { erreur: "Message trop long (4000 caractères au plus)." };

  try {
    const message = await apiFetch<Message>(`/conversations/${conversationId}/messages`, {
      methode: "POST",
      corps: { contenu: texte },
      ...(await options()),
    });
    revalider();
    return message;
  } catch (erreur) {
    if (erreur instanceof ApiError && erreur.statut < 500) return { erreur: "Le message n'est pas parti. Réessayez." };
    throw erreur;
  }
}

/** Message reçu en direct dans la conversation ouverte : elle reste lue. */
export async function marquerLuAction(conversationId: string): Promise<void> {
  if (!UUID.test(conversationId)) return;
  await apiFetch(`/conversations/${conversationId}/lu`, { methode: "POST", ...(await options()) }).catch(() => undefined);
  revalider();
}

/** « Discussion de l'événement » depuis sa fiche : créée au premier clic. */
export async function ouvrirConversationEvenementAction(donnees: FormData): Promise<void> {
  const evenementId = String(donnees.get("evenement_id") ?? "");
  if (!UUID.test(evenementId)) return;
  const { id } = await apiFetch<{ id: string }>(`/evenements/${evenementId}/conversation`, { methode: "POST", ...(await options()) });
  revalider();
  redirect(`${base(donnees)}/${id}`);
}
