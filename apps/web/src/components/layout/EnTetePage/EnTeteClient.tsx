"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export type EnTeteProps = {
  titre: string;
  /** 1 : écran de la barre du bas (titre seul). 2 : écran ouvert depuis un autre (retour et nom de l'asso). */
  niveau?: 1 | 2;
  /** Page de retour sur mobile, sans le préfixe /m. */
  retour?: string;
  nomAsso?: string;
  info?: string;
  action?: ReactNode;
};

/** En-têtes des maquettes : mobile (retour, nom de l'asso, titre 24px) et ordinateur (titre 32px). */
export function EnTeteClient({ titre, niveau = 2, retour = "/plus", nomAsso, info, action }: EnTeteProps) {
  const mobile = usePathname().startsWith("/m");

  if (!mobile) {
    return (
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          {info && <p className="text-[15px] text-muted">{info}</p>}
          <h1 className="text-[32px] leading-tight font-bold text-ink">{titre}</h1>
        </div>
        {action && <div className="flex flex-wrap gap-2.5">{action}</div>}
      </header>
    );
  }

  if (niveau === 1) {
    return (
      <header className="mb-4 flex items-center gap-2.5">
        <h1 className="flex-1 text-2xl leading-tight font-bold text-ink">{titre}</h1>
        {action}
      </header>
    );
  }

  return (
    <header className="mb-4">
      <div className="-ml-2.5 flex items-center gap-1">
        <Link href={retour === "/" ? "/m" : `/m${retour}`} aria-label="Retour" className="flex size-11 flex-none items-center justify-center rounded-xl text-ink hover:bg-brand-50">
          <ChevronLeft className="size-[22px]" aria-hidden />
        </Link>
        <div className="min-w-0 flex-1">
          {nomAsso && <p className="truncate text-[13px] text-muted">{nomAsso}</p>}
          <h1 className="text-2xl leading-tight font-bold text-ink">{titre}</h1>
        </div>
        {action}
      </div>
      {info && <p className="mt-1 text-[15px] text-muted">{info}</p>}
    </header>
  );
}
