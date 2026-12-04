"use client";

import { Minus, Plus } from "lucide-react";
import { useActionState } from "react";
import { ajusterStockAction, type EtatAjustement } from "@/features/stock/actions";
import { cx } from "@/lib/cx";

const INITIAL: EtatAjustement = {};

/** − et + d'un produit (maquettes M-Stock, B-Stock). Chaque clic est noté avec la personne et l'heure. */
export function Quantite({ id, nom, quantite, bas }: { id: string; nom: string; quantite: string; bas: boolean }) {
  const [etat, action, enCours] = useActionState(ajusterStockAction, INITIAL);

  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <input type="hidden" name="article_id" value={id} />
      <div aria-busy={enCours || undefined} className={cx("inline-flex items-center rounded-xl border bg-card", bas ? "border-line-strong" : "border-line")}>
        <button type="submit" name="sens" value="moins" disabled={enCours || Number(quantite) <= 0} aria-label={`Retirer un : ${nom}`} className="flex size-11 items-center justify-center rounded-l-xl text-ink hover:bg-brand-50 disabled:opacity-40">
          <Minus className="size-5" aria-hidden />
        </button>
        <span aria-live="polite" className="min-w-10 text-center text-[17px] font-bold text-ink tabular-nums">{quantite}</span>
        <button type="submit" name="sens" value="plus" disabled={enCours} aria-label={`Ajouter un : ${nom}`} className="flex size-11 items-center justify-center rounded-r-xl text-ink hover:bg-brand-50 disabled:opacity-40">
          <Plus className="size-5" aria-hidden />
        </button>
      </div>
      {etat.erreur && <p role="alert" className="text-sm font-medium text-danger-strong">{etat.erreur}</p>}
    </form>
  );
}
