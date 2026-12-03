import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { BureauShell } from "@/components/layout/BureauShell";
import type { TopBarItem } from "@/components/layout/TopBar";
import { apiFetch } from "@/lib/api";
import { modulesActifs } from "@/lib/modules";
import { estDirigeant } from "@/lib/role";
import { jetonAcces, structureCourante } from "@/lib/session";

const ITEMS_BASE: (TopBarItem & { module?: string })[] = [
  { href: "/tableau-de-bord", label: "Tableau de bord" },
  { href: "/agenda", label: "Agenda", module: "planning" },
  { href: "/dispos", label: "Disponibilités", module: "planning" },
  { href: "/taches", label: "Tâches", module: "planning" },
  { href: "/stock", label: "Stock", module: "stock" },
  { href: "/messagerie", label: "Messagerie", module: "messagerie" },
];

// menu : réservé au menu utilisateur (avatar, déconnexion...), à poser quand il existera.
export default async function BureauLayout({ children }: { children: ReactNode }) {
  const structureId = await structureCourante();
  if (!structureId) {
    redirect("/choisir-structure");
  }

  const [structure, dirigeant, modules] = await Promise.all([
    apiFetch<{ nom: string }>("/structure", { jeton: await jetonAcces(), structureId }),
    estDirigeant(),
    modulesActifs(),
  ]);
  const items = ITEMS_BASE.filter((i) => !i.module || modules.has(i.module));
  const ITEMS = dirigeant && modules.has("planning") ? [...items, { href: "/groupes", label: "Groupes" }] : items;

  return (
    <BureauShell structure={structure.nom} items={ITEMS} menu={null}>
      {children}
    </BureauShell>
  );
}
