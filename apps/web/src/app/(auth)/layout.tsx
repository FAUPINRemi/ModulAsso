import type { ReactNode } from "react";

// Écrans hors asso (Bienvenue, Connexion, Créer, Choisir, Aucune asso) : une colonne blanche
// pleine hauteur, comme les maquettes M-*. Sur ordinateur, la même colonne au centre.
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main id="contenu" className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-card">
      {children}
    </main>
  );
}
