import type { ReactNode } from "react";

/**
 * Mise en page bureau : la colonne de navigation à gauche, le contenu à droite (1120px au plus).
 * Une page marquée data-pleine-page (Messagerie, maquette B-Messagerie) prend toute la place.
 */
export function BureauShell({ navigation, children }: { navigation: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-canvas">
      {navigation}
      <main id="contenu" className="min-w-0 flex-1 px-10 py-8 has-[[data-pleine-page]]:p-0">
        <div className="mx-auto max-w-[1120px] has-[[data-pleine-page]]:max-w-none">{children}</div>
      </main>
    </div>
  );
}
