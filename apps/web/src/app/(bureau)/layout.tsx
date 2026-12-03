import type { ReactNode } from "react";
import { BureauShell } from "@/components/layout/BureauShell";
import type { TopBarItem } from "@/components/layout/TopBar";

const ITEMS: TopBarItem[] = [{ href: "/tableau-de-bord", label: "Tableau de bord" }];

// menu : réservé au menu utilisateur (avatar, déconnexion...), à poser quand il existera.
export default function BureauLayout({ children }: { children: ReactNode }) {
  return (
    <BureauShell structure="Alvéo" items={ITEMS} menu={null}>
      {children}
    </BureauShell>
  );
}
