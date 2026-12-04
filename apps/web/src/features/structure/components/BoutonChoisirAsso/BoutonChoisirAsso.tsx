"use client";

import { Loader2 } from "lucide-react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { cx } from "@/lib/cx";

/**
 * Bouton d'un formulaire de choix d'asso : montre tout de suite que le clic est pris
 * (roue et bouton grisé), et dit au serveur quelle vue ouvrir ensuite.
 */
export function BoutonChoisirAsso({ className, children, actif }: { className: string; children: ReactNode; actif?: boolean }) {
  const { pending } = useFormStatus();
  const mobile = usePathname().startsWith("/m");

  return (
    <>
      <input type="hidden" name="vue" value={mobile ? "mobile" : "bureau"} />
      <button type="submit" aria-current={actif || undefined} aria-busy={pending || undefined} disabled={pending} className={cx(className, pending && "opacity-70")}>
        {children}
        {pending && <Loader2 className="size-5 flex-none animate-spin text-brand-600" aria-label="Ouverture en cours" />}
      </button>
    </>
  );
}
