"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

export async function creerGroupeAction(donnees: FormData): Promise<void> {
  const nom = String(donnees.get("nom") ?? "").trim();
  if (!nom) {
    return;
  }

  await apiFetch("/groupes", {
    methode: "POST",
    corps: { nom },
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  });

  revalidatePath("/groupes");
}

export async function supprimerGroupeAction(donnees: FormData): Promise<void> {
  const id = String(donnees.get("id") ?? "");
  if (!id) {
    return;
  }

  await apiFetch(`/groupes/${id}`, {
    methode: "DELETE",
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  });

  revalidatePath("/groupes");
}
