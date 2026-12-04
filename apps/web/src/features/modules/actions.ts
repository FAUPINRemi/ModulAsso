"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

const CODE = /^[a-z0-9_-]{1,40}$/;

/** Active ou coupe un module. L'API vérifie que la personne est dirigeante. */
export async function basculerModuleAction(code: string, actif: boolean): Promise<{ ok: boolean }> {
  if (!CODE.test(code) || typeof actif !== "boolean") {
    return { ok: false };
  }

  try {
    await apiFetch(`/modules/${code}`, {
      methode: "PATCH",
      corps: { actif },
      jeton: await jetonAcces(),
      structureId: await structureCourante(),
    });
  } catch {
    return { ok: false };
  }

  // Les menus (colonne bureau, barre du bas, menu Plus) dépendent des modules actifs.
  revalidatePath("/", "layout");
  return { ok: true };
}
