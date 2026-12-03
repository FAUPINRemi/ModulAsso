"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

export async function creerConversationAction(donnees: FormData): Promise<void> {
  const nom = String(donnees.get("nom") ?? "").trim();
  const participantIds = donnees.getAll("participant_ids").map(String);

  const { id } = await apiFetch<{ id: string }>("/conversations", {
    methode: "POST",
    corps: { nom: nom || null, participant_ids: participantIds },
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  });

  revalidatePath("/messagerie");
  revalidatePath("/m/messagerie");
  redirect(`/messagerie/${id}`);
}

export async function envoyerMessageAction(donnees: FormData): Promise<void> {
  const conversationId = String(donnees.get("conversation_id") ?? "");
  const contenu = String(donnees.get("contenu") ?? "").trim();
  if (!conversationId || !contenu) {
    return;
  }

  await apiFetch(`/conversations/${conversationId}/messages`, {
    methode: "POST",
    corps: { contenu },
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  });

  revalidatePath(`/messagerie/${conversationId}`);
  revalidatePath(`/m/messagerie/${conversationId}`);
}
