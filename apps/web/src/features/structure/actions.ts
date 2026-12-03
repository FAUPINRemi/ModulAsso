"use server";

import { redirect } from "next/navigation";
import { choisirStructure } from "@/lib/session";

export async function choisirStructureAction(donnees: FormData): Promise<void> {
  const structureId = String(donnees.get("structure_id") ?? "");
  if (!structureId) {
    return;
  }

  await choisirStructure(structureId);
  redirect("/");
}
