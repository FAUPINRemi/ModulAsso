"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Les composants partagés bureau et mobile affichent parfois un bloc propre à une vue. */
const estMobile = (p: string) => p === "/m" || p.startsWith("/m/");

export function SeulementMobile({ children }: { children: ReactNode }) {
  return estMobile(usePathname()) ? children : null;
}

export function SeulementBureau({ children }: { children: ReactNode }) {
  return estMobile(usePathname()) ? null : children;
}

/** Chemin de la page dans la vue courante : "/benevoles" devient "/m/benevoles" sur mobile. */
export function useCheminVue() {
  const mobile = estMobile(usePathname());
  return (chemin: string) => (mobile ? (chemin === "/" ? "/m" : `/m${chemin}`) : chemin);
}
