import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { BureauShell } from "@/components/layout/BureauShell";
import type { TopBarItem } from "@/components/layout/TopBar";
import { apiFetch } from "@/lib/api";
import { estDirigeant } from "@/lib/role";
import { jetonAcces, structureCourante } from "@/lib/session";

const ITEMS_BASE: TopBarItem[] = [
  { href: "/tableau-de-bord", label: "Tableau de bord" },
  { href: "/agenda", label: "Agenda" },
  { href: "/dispos", label: "Disponibilités" },
  { href: "/taches", label: "Tâches" },
  { href: "/stock", label: "Stock" },
  { href: "/messagerie", label: "Messagerie" },
];

// menu : réservé au menu utilisateur (avatar, déconnexion...), à poser quand il existera.
export default async function BureauLayout({ children }: { children: ReactNode }) {
  const structureId = await structureCourante();
  if (!structureId) {
    redirect("/choisir-structure");
  }

  const [structure, dirigeant] = await Promise.all([
    apiFetch<{ nom: string }>("/structure", { jeton: await jetonAcces(), structureId }),
    estDirigeant(),
  ]);
  const ITEMS = dirigeant ? [...ITEMS_BASE, { href: "/groupes", label: "Groupes" }] : ITEMS_BASE;

  return (
    <BureauShell structure={structure.nom} items={ITEMS} menu={null}>
      {children}
    </BureauShell>
  );
}
