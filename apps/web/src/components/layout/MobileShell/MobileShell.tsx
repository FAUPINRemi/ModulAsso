import type { ReactNode } from "react";
import { BottomNav, type BottomNavItem } from "../BottomNav";

/** Mise en page mobile : une colonne étroite sur fond doux et la barre du bas. */
export function MobileShell({ items, children }: { items: BottomNavItem[]; children: ReactNode }) {
  return (
    <div className="mx-auto min-h-dvh max-w-md bg-canvas">
      <main id="contenu" className="px-4 pt-4 pb-32">
        {children}
      </main>
      <BottomNav items={items} />
    </div>
  );
}
