"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

export async function participerAction(donnees: FormData): Promise<void> {
  const evenementId = String(donnees.get("evenement_id") ?? "");
  const statut = String(donnees.get("statut") ?? "");
  if (!evenementId || !statut) {
    return;
  }

  await apiFetch(`/evenements/${evenementId}/participation`, {
    methode: "PUT",
    corps: { statut },
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  });

  revalidatePath("/agenda");
  revalidatePath("/m/agenda");
}
