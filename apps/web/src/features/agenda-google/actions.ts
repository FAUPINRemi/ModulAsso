"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

/** Délier Google Agenda. Les événements déjà ajoutés restent dans l'agenda Google. */
export async function delierGoogleAction(): Promise<void> {
  const jeton = await jetonAcces();
  if (!jeton) return;
  await apiFetch("/moi/agenda-google", { methode: "DELETE", jeton, structureId: await structureCourante() });
  revalidatePath("/agenda");
  revalidatePath("/m/agenda");
}
