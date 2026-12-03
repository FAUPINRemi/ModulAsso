import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { MobileShell } from "@/components/layout/MobileShell";
import type { BottomNavItem } from "@/components/layout/BottomNav";
import { structureCourante } from "@/lib/session";

const ITEMS: BottomNavItem[] = [
  { href: "/m", label: "Accueil", icon: "home" },
  { href: "/m/agenda", label: "Agenda", icon: "calendar" },
  { href: "/m/dispos", label: "Dispos", icon: "dispos" },
  { href: "/m/taches", label: "Tâches", icon: "taches" },
];

export default async function MobileLayout({ children }: { children: ReactNode }) {
  if (!(await structureCourante())) {
    redirect("/m/choisir-structure");
  }

  return <MobileShell items={ITEMS}>{children}</MobileShell>;
}
