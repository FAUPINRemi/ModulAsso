"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUTS = ["actif", "suspendu", "parti"];

async function modifierMembre(id: string, corps: Record<string, string>): Promise<void> {
  await apiFetch(`/membres/${id}`, { methode: "PATCH", corps, jeton: await jetonAcces(), structureId: await structureCourante() });
  for (const p of ["/benevoles", "/m/benevoles", `/benevoles/${id}`, `/m/benevoles/${id}`]) revalidatePath(p);
}

/** Changer le rôle d'un membre. Dirigeant seulement (vérifié par l'API). */
export async function changerRoleAction(donnees: FormData): Promise<void> {
  const id = String(donnees.get("id") ?? "");
  const roleId = String(donnees.get("role_id") ?? "");
  if (!UUID.test(id) || !UUID.test(roleId)) return;
  await modifierMembre(id, { role_id: roleId });
}

/** Suspendre, réactiver ou retirer un membre de l'asso. */
export async function changerStatutAction(donnees: FormData): Promise<void> {
  const id = String(donnees.get("id") ?? "");
  const statut = String(donnees.get("statut") ?? "");
  if (!UUID.test(id) || !STATUTS.includes(statut)) return;
  await modifierMembre(id, { statut });
}
