"use server";

import { redirect } from "next/navigation";
import { DESKTOP_HOME, MOBILE_HOME } from "@/lib/device";
import { choisirStructure } from "@/lib/session";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function choisirStructureAction(donnees: FormData): Promise<void> {
  const structureId = String(donnees.get("structure_id") ?? "");
  if (!UUID.test(structureId)) {
    return;
  }

  await choisirStructure(structureId);
  // Droit vers l'accueil de la bonne vue : évite deux redirections (/, puis /tableau-de-bord, puis /m).
  redirect(donnees.get("vue") === "mobile" ? MOBILE_HOME : DESKTOP_HOME);
}
