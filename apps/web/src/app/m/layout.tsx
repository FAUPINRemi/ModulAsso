import type { ReactNode } from "react";
import { MobileShell } from "@/components/layout/MobileShell";
import type { BottomNavItem } from "@/components/layout/BottomNav";

const ITEMS: BottomNavItem[] = [{ href: "/m", label: "Accueil", icon: "home" }];

export default function MobileLayout({ children }: { children: ReactNode }) {
  return <MobileShell items={ITEMS}>{children}</MobileShell>;
}
