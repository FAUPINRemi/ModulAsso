"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import { jetonAcces } from "@/lib/session";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUTS = ["active", "refusee", "suspendue"];

/** Accepter, refuser, suspendre ou rouvrir une asso. L'API vérifie le statut de super admin. */
export async function changerStatutStructureAction(donnees: FormData): Promise<void> {
  const id = String(donnees.get("id") ?? "");
  const statut = String(donnees.get("statut") ?? "");
  if (!UUID.test(id) || !STATUTS.includes(statut)) return;

  await apiFetch(`/admin/structures/${id}`, { methode: "PATCH", corps: { statut }, jeton: await jetonAcces() });
  revalidatePath("/admin");
}
