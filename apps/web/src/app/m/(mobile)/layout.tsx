import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { MobileShell } from "@/components/layout/MobileShell";
import type { BottomNavItem } from "@/components/layout/BottomNav";
import { modulesActifs } from "@/lib/modules";
import { structureCourante } from "@/lib/session";

const ITEMS_BASE: (BottomNavItem & { module?: string })[] = [
  { href: "/m", label: "Accueil", icon: "home" },
  { href: "/m/agenda", label: "Agenda", icon: "calendar", module: "planning" },
  { href: "/m/dispos", label: "Dispos", icon: "dispos", module: "planning" },
  { href: "/m/taches", label: "Tâches", icon: "taches", module: "planning" },
  { href: "/m/stock", label: "Stock", icon: "stock", module: "stock" },
];

export default async function MobileLayout({ children }: { children: ReactNode }) {
  if (!(await structureCourante())) {
    redirect("/m/choisir-structure");
  }

  const modules = await modulesActifs();
  const items = ITEMS_BASE.filter((i) => !i.module || modules.has(i.module));

  return <MobileShell items={items}>{children}</MobileShell>;
}
