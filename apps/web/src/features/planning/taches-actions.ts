"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

function revalider(): void {
  revalidatePath("/agenda");
  revalidatePath("/m/agenda");
  revalidatePath("/tableau-de-bord");
  revalidatePath("/m");
}

export async function creerTacheAction(donnees: FormData): Promise<void> {
  const titre = String(donnees.get("titre") ?? "").trim();
  if (!titre) {
    return;
  }

  await apiFetch("/taches", {
    methode: "POST",
    corps: { titre },
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  });

  revalider();
}

export async function basculerTacheAction(donnees: FormData): Promise<void> {
  const id = String(donnees.get("id") ?? "");
  const faite = donnees.get("faite") === "1";
  if (!id) {
    return;
  }

  await apiFetch(`/taches/${id}/faite`, {
    methode: "PUT",
    corps: { faite: !faite },
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  });

  revalider();
}

export async function supprimerTacheAction(donnees: FormData): Promise<void> {
  const id = String(donnees.get("id") ?? "");
  if (!id) {
    return;
  }

  await apiFetch(`/taches/${id}`, {
    methode: "DELETE",
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  });

  revalider();
}
