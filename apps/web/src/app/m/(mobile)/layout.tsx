import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { TempsReel } from "@/components/feedback/TempsReel";
import { MobileShell } from "@/components/layout/MobileShell";
import type { BottomNavItem } from "@/components/layout/BottomNav";
import { compteurs } from "@/lib/compteurs";
import { moduleVisible, etatModules } from "@/lib/modules";
import { structureCourante } from "@/lib/session";

// Maquette : Accueil, Agenda, Messages, Dispos, Plus. Tout le reste s'ouvre depuis « Plus ».
const PAGES_DE_PLUS = [
  "/m/benevoles", "/m/groupes", "/m/rappels", "/m/stock", "/m/materiel", "/m/documents",
  "/m/modules", "/m/importer", "/m/personnaliser", "/m/profil",
];

const ITEMS_BASE: (BottomNavItem & { module?: string })[] = [
  { href: "/m", label: "Accueil", icon: "home" },
  { href: "/m/agenda", label: "Agenda", icon: "calendar", module: "planning", prefixes: ["/m/taches"] },
  { href: "/m/messagerie", label: "Messages", icon: "messages", module: "messagerie" },
  { href: "/m/dispos", label: "Dispos", icon: "dispos", module: "planning" },
  { href: "/m/plus", label: "Plus", icon: "plus", prefixes: PAGES_DE_PLUS },
];

export default async function MobileLayout({ children }: { children: ReactNode }) {
  if (!(await structureCourante())) {
    redirect("/m/choisir-structure");
  }

  const [modules, nonLus] = await Promise.all([etatModules(), compteurs()]);
  const items = ITEMS_BASE.filter((i) => moduleVisible(modules, i.module)).map((i) =>
    i.href === "/m/messagerie" ? { ...i, pastille: nonLus.messages } : i,
  );

  return (
    <MobileShell items={items}>
      <TempsReel />
      {children}
    </MobileShell>
  );
}
