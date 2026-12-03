"use client";

import { Check, ChevronDown, ChevronsUpDown, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { choisirStructureAction } from "@/features/structure/actions";
import { BoutonChoisirAsso } from "@/features/structure/components/BoutonChoisirAsso";
import { cx } from "@/lib/cx";

export type AssoChoix = { id: string; nom: string; role: string; initiales: string };

type Props = { assos: AssoChoix[]; courante: AssoChoix | undefined; variante: "mobile" | "bureau" };

const TONS = ["bg-brand-50 text-brand-700", "bg-maybe-soft text-maybe-strong", "bg-ok-soft text-ok-strong"];

/**
 * Maquettes M-ChangerAsso et B-ChangerAsso : sur mobile une feuille monte du bas,
 * sur ordinateur une fenêtre s'ouvre sous le sélecteur de la colonne de gauche.
 */
export function ChangerAsso({ assos, courante, variante }: Props) {
  const [ouvert, setOuvert] = useState(false);
  const fermerRef = useRef<HTMLButtonElement>(null);
  const nom = courante?.nom ?? "Mon association";

  useEffect(() => {
    if (!ouvert) return;
    fermerRef.current?.focus();
    const touche = (e: KeyboardEvent) => e.key === "Escape" && setOuvert(false);
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [ouvert]);

  const liste = (
    <ul className="flex flex-col gap-1.5">
      {assos.map((a, i) => {
        const actif = a.id === courante?.id;
        return (
          <li key={a.id}>
            <form action={choisirStructureAction}>
              <input type="hidden" name="structure_id" value={a.id} />
              <BoutonChoisirAsso
                actif={actif}
                className={cx(
                  "flex w-full items-center gap-3 rounded-[14px] p-2 px-3 text-left text-ink",
                  variante === "mobile" ? "min-h-16 border" : "min-h-14",
                  actif ? "border-2 border-brand-600 bg-brand-50" : "border-line bg-card hover:bg-brand-50",
                )}
              >
                <span aria-hidden className={cx("flex size-[42px] flex-none items-center justify-center rounded-xl font-bold", TONS[i % TONS.length])}>
                  {a.initiales}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{a.nom}</span>
                  <span className="block text-sm text-muted">{a.role}</span>
                </span>
                {actif && <Check className="size-[22px] text-brand-600" strokeWidth={2.6} aria-hidden />}
              </BoutonChoisirAsso>
            </form>
          </li>
        );
      })}
    </ul>
  );

  const aide = <p className="px-1 text-sm text-muted">Pour rejoindre une autre asso, ouvrez le lien d&apos;invitation qu&apos;elle vous envoie.</p>;

  if (variante === "bureau") {
    return (
      <div className="relative">
        <button
          type="button"
          aria-expanded={ouvert}
          aria-label={`Changer d'association. Actuelle : ${nom}`}
          onClick={() => setOuvert((o) => !o)}
          className="flex min-h-14 w-full items-center gap-2.5 rounded-[14px] border border-line p-1.5 px-2 text-left text-ink hover:bg-brand-50"
        >
          <span aria-hidden className="flex size-10 flex-none items-center justify-center rounded-xl bg-brand-900 text-lg font-bold text-white">
            {nom.charAt(0).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1 font-bold leading-tight">{nom}</span>
          <ChevronsUpDown className="size-[18px] text-muted" aria-hidden />
        </button>
        {ouvert && (
          <>
            <button type="button" aria-label="Fermer" className="fixed inset-0 z-40 cursor-default" onClick={() => setOuvert(false)} ref={fermerRef} />
            <div role="dialog" aria-label="Mes associations" className="absolute top-16 left-0 z-50 flex w-[340px] flex-col gap-1 rounded-[20px] border border-line bg-card p-2.5 shadow-[0_12px_32px_rgb(13_42_47/0.18)]">
              <h2 className="px-2.5 pt-2 pb-1 text-sm font-bold text-muted">Mes associations</h2>
              {liste}
              <div className="mt-1 border-t border-line px-1.5 pt-2">{aide}</div>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        aria-expanded={ouvert}
        aria-label={`Changer d'association. Actuelle : ${nom}`}
        onClick={() => setOuvert(true)}
        className="-mt-2.5 -mb-2 inline-flex min-h-11 max-w-full items-center gap-1 text-sm font-bold text-brand-700"
      >
        <span className="truncate">{nom}</span>
        <ChevronDown className="size-4 flex-none" strokeWidth={2.4} aria-hidden />
      </button>
      {ouvert && (
        <div className="fixed inset-0 z-50 mx-auto max-w-md">
          <button type="button" aria-label="Fermer" className="absolute inset-0 bg-[rgb(13_27_30/0.45)]" onClick={() => setOuvert(false)} />
          <div role="dialog" aria-modal="true" aria-labelledby="changer-asso-titre" className="absolute inset-x-0 bottom-0 flex flex-col gap-3 rounded-t-3xl bg-card px-4 pt-2.5 pb-7 shadow-[0_-8px_30px_rgb(13_42_47/0.18)]">
            <span aria-hidden className="h-[5px] w-10 self-center rounded-full bg-line-strong" />
            <div className="flex items-center justify-between">
              <h2 id="changer-asso-titre" className="text-[19px] font-bold text-ink">Changer d&apos;association</h2>
              <button ref={fermerRef} type="button" aria-label="Fermer" onClick={() => setOuvert(false)} className="flex size-11 items-center justify-center rounded-xl text-ink hover:bg-brand-50">
                <X className="size-[22px]" aria-hidden />
              </button>
            </div>
            {liste}
            {aide}
          </div>
        </div>
      )}
    </>
  );
}
