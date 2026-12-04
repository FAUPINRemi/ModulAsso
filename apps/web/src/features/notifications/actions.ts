"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function marquer(corps: { id?: string }) {
  await apiFetch("/notifications/lues", {
    methode: "POST",
    corps,
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  });
  revalidatePath("/notifications");
  revalidatePath("/m/notifications");
}

/** Une notification ouverte est lue. Appelée au clic, sans attendre : l'ouverture du lien ne dépend pas d'elle. */
export async function marquerLueAction(id: string): Promise<void> {
  if (!UUID.test(id)) return;
  await marquer({ id });
}

/** « Tout marquer comme lu ». */
export async function toutMarquerLuAction(): Promise<void> {
  await marquer({});
}
