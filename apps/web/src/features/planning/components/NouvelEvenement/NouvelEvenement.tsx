import { notFound } from "next/navigation";
import { EnTetePage } from "@/components/layout/EnTetePage";
import { assoCourante } from "@/features/structure/mes-structures";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";
import { NouvelEvenementForm } from "./NouvelEvenementForm";

/** Créer un événement. Dirigeant et responsable. */
export async function NouvelEvenement() {
  const { courante } = await assoCourante();
  if (courante?.role_code !== "dirigeant" && courante?.role_code !== "responsable") notFound();

  const lieux = await apiFetch<{ id: string; nom: string }[]>("/lieux", {
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  }).catch(() => []);
  const aujourdhui = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

  return (
    <>
      <EnTetePage titre="Nouvel événement" retour="/agenda" />
      <NouvelEvenementForm lieux={lieux} aujourdhui={aujourdhui} />
    </>
  );
}
