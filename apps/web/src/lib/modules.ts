import "server-only";
import { notFound } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

type ModuleApi = { code: string; nom: string; actif: boolean };

/** Codes des modules actifs pour la structure courante. */
export async function modulesActifs(): Promise<Set<string>> {
  const modules = await apiFetch<ModuleApi[]>("/modules", {
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  });

  return new Set(modules.filter((m) => m.actif).map((m) => m.code));
}

/** 404 si le module n'est pas actif pour la structure courante. */
export async function exigerModule(code: string): Promise<void> {
  if (!(await modulesActifs()).has(code)) {
    notFound();
  }
}
