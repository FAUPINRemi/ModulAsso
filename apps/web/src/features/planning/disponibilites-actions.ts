"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

export async function definirDisponibiliteAction(donnees: FormData): Promise<void> {
  const jour = String(donnees.get("jour") ?? "");
  const statut = String(donnees.get("statut") ?? "");
  if (!jour || !statut) {
    return;
  }

  await apiFetch(`/disponibilites/${jour}`, {
    methode: "PUT",
    corps: { statut },
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  });

  revalidatePath("/dispos");
  revalidatePath("/m/dispos");
}
