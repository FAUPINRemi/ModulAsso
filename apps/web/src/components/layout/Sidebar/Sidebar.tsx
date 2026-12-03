"use client";

import {
  AlarmClock, Briefcase, CalendarDays, CircleCheck, FileText, House, LayoutGrid, MessageCircle, Package, Upload, Users, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Pastille } from "@/components/ui/Pastille";
import { cx } from "@/lib/cx";

export type SidebarIcone =
  | "accueil" | "agenda" | "dispos" | "benevoles" | "messagerie" | "rappels" | "stock" | "materiel" | "documents" | "modules" | "importer";

const ICONES: Record<SidebarIcone, LucideIcon> = {
  accueil: House,
  agenda: CalendarDays,
  dispos: CircleCheck,
  benevoles: Users,
  messagerie: MessageCircle,
  rappels: AlarmClock,
  stock: Package,
  materiel: Briefcase,
  documents: FileText,
  modules: LayoutGrid,
  importer: Upload,
};

/** pastille : nombre de non lus affiché à droite (Messagerie). */
export type SidebarLien = { href: string; label: string; icone: SidebarIcone; prefixes?: string[]; pastille?: number };

type Props = {
  selecteur: ReactNode;
  liens: SidebarLien[];
  reglages: SidebarLien[];
  personne: { nom: string; role: string };
};

function Lien({ lien, pathname }: { lien: SidebarLien; pathname: string }) {
  const Icone = ICONES[lien.icone];
  const actif = [lien.href, ...(lien.prefixes ?? [])].some((p) => pathname === p || pathname.startsWith(`${p}/`));
  return (
    <Link
      href={lien.href}
      aria-current={actif ? "page" : undefined}
      className={cx(
        "flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px]",
        actif ? "bg-brand-50 font-bold text-brand-700" : "text-ink hover:bg-off-soft",
      )}
    >
      <Icone className="size-5" aria-hidden />
      <span className="flex-1">{lien.label}</span>
      <Pastille n={lien.pastille ?? 0} libelle="non lus" />
    </Link>
  );
}

/** Maquette B-Tableau : colonne de gauche de 248px, sélecteur d'asso en haut, la personne en bas. */
export function Sidebar({ selecteur, liens, reglages, personne }: Props) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigation principale"
      className="sticky top-0 flex h-dvh w-[248px] flex-none flex-col gap-[18px] overflow-y-auto border-r border-line bg-card px-3.5 py-5"
    >
      {selecteur}
      <div className="flex flex-col gap-0.5">
        {liens.map((l) => (
          <Lien key={l.href} lien={l} pathname={pathname} />
        ))}
      </div>
      {reglages.length > 0 && (
        <div className="flex flex-col gap-0.5">
          <p className="px-3 pb-1 text-[13px] font-bold text-muted">Réglages de l&apos;asso</p>
          {reglages.map((l) => (
            <Lien key={l.href} lien={l} pathname={pathname} />
          ))}
        </div>
      )}
      <Link href="/profil" className="mt-auto flex items-center gap-2.5 rounded-xl border-t border-line px-2 py-2.5 hover:bg-off-soft">
        <span aria-hidden className="flex size-10 flex-none items-center justify-center rounded-full bg-off-soft font-bold text-ink">
          {personne.nom.charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-bold text-ink">{personne.nom}</span>
          <span className="block text-[13px] text-muted">{personne.role}</span>
        </span>
      </Link>
    </nav>
  );
}
