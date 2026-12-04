import Link from "next/link";
import type { ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";
import { SeulementBureau, SeulementMobile } from "@/components/layout/Vue";
import { Cloche } from "@/features/notifications/components/Cloche";
import { ChangerAssoServeur } from "@/features/structure/components/ChangerAsso";
import { cx } from "@/lib/cx";

const BOUTON_CARRE = "flex size-11 flex-none items-center justify-center rounded-xl border border-line bg-card text-ink hover:bg-brand-50";

/**
 * En-tête des accueils. Mobile : nom de l'asso (touché, la feuille « Changer d'association » monte),
 * « Accueil », puis Modifier l'accueil (dirigeant) et Notifications. Ordinateur : le sélecteur est dans la colonne.
 */
export function EnTeteAccueil({ nomAsso, encadrant = false }: { nomAsso: string; encadrant?: boolean }) {
  return (
    <>
      <SeulementMobile>
        <header className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <ChangerAssoServeur variante="mobile" />
            <h1 className="text-2xl leading-tight font-bold text-ink">Accueil</h1>
          </div>
          {encadrant && (
            <Link href="/m/personnaliser" aria-label="Modifier l'accueil" className={BOUTON_CARRE}>
              <SlidersHorizontal className="size-5" aria-hidden />
            </Link>
          )}
          <Cloche href="/m/notifications" className={BOUTON_CARRE} />
        </header>
      </SeulementMobile>
      <SeulementBureau>
        <header className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[15px] text-muted">{nomAsso}</p>
            <h1 className="text-[32px] leading-tight font-bold text-ink">Accueil</h1>
          </div>
          <Cloche href="/notifications" className={BOUTON_CARRE} />
        </header>
      </SeulementBureau>
    </>
  );
}

/** Titre de section gris, avec un lien à droite si besoin (« Agenda », « Tout voir »). */
export function Section({ titre, lien, children }: { titre: string; lien?: { href: string; texte: string }; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-bold text-muted">{titre}</h2>
        {lien && (
          <Link href={lien.href} className="flex min-h-9 items-center text-sm font-bold text-brand-700 hover:underline">
            {lien.texte}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

/** Liste blanche aux lignes séparées, comme les blocs des maquettes. */
export function ListeBloc({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx("overflow-hidden rounded-2xl border border-line bg-card [&>*+*]:border-t [&>*+*]:border-line", className)}>
      {children}
    </div>
  );
}

/** Pastille de date : « DIM. » au-dessus de « 11 ». */
export function PastilleDate({ jour, numero }: { jour: string; numero: string }) {
  return (
    <span className="w-11 flex-none text-center leading-tight">
      <span className="block text-xs font-bold text-muted">{jour}.</span>
      <span className="block text-xl font-bold text-ink">{numero}</span>
    </span>
  );
}

export function Vide({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-line bg-card p-4 text-[15px] text-muted">{children}</p>;
}
