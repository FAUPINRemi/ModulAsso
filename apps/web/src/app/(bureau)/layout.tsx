import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { BureauShell } from "@/components/layout/BureauShell";
import type { TopBarItem } from "@/components/layout/TopBar";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

const ITEMS: TopBarItem[] = [
  { href: "/tableau-de-bord", label: "Tableau de bord" },
  { href: "/agenda", label: "Agenda" },
];

// menu : réservé au menu utilisateur (avatar, déconnexion...), à poser quand il existera.
export default async function BureauLayout({ children }: { children: ReactNode }) {
  const structureId = await structureCourante();
  if (!structureId) {
    redirect("/choisir-structure");
  }

  const structure = await apiFetch<{ nom: string }>("/structure", { jeton: await jetonAcces(), structureId });

  return (
    <BureauShell structure={structure.nom} items={ITEMS} menu={null}>
      {children}
    </BureauShell>
  );
}
