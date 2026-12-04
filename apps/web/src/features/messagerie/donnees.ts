import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ApiError, apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";
import type { ConversationDetail, ConversationResume, Message } from "./types";

async function lire<T>(chemin: string): Promise<T> {
  return apiFetch<T>(chemin, { jeton: await jetonAcces(), structureId: await structureCourante() });
}

export const listeConversations = cache(() => lire<ConversationResume[]>("/conversations"));

/** Détail et messages d'une conversation. Lire les messages la marque comme lue. Introuvable : 404. */
export async function conversationEtMessages(id: string): Promise<{ conversation: ConversationDetail; messages: Message[] }> {
  try {
    const conversation = await lire<ConversationDetail>(`/conversations/${id}`);
    const messages = await lire<Message[]>(`/conversations/${id}/messages`);
    return { conversation, messages };
  } catch (erreur) {
    if (erreur instanceof ApiError && [400, 403, 404].includes(erreur.statut)) notFound();
    throw erreur;
  }
}

export type MembreChoix = { id: string; utilisateur_id: string; prenom: string | null; nom: string | null; statut?: string };

export const membresActifs = async () =>
  (await lire<MembreChoix[]>("/membres")).filter((m) => !m.statut || m.statut === "actif");
