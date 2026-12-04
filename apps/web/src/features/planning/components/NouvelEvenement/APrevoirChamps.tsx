"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";
import { fieldClasses, Input } from "@/components/ui/Input";
import { cx } from "@/lib/cx";

type Ligne = { cle: number };

/** Lignes « À prévoir » du formulaire de création : matériel ou document à prendre, quantité facultative. */
export function APrevoirChamps() {
  const [lignes, setLignes] = useState<Ligne[]>([{ cle: 0 }]);
  const ajouter = () => setLignes((l) => [...l, { cle: (l.at(-1)?.cle ?? 0) + 1 }]);
  const retirer = (cle: number) => setLignes((l) => (l.length > 1 ? l.filter((x) => x.cle !== cle) : l));

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-sm font-semibold text-ink">Matériel ou document à prendre</legend>
      {lignes.map((ligne, i) => (
        <div key={ligne.cle} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-xl border border-line p-2">
          <Input name="a_prevoir_libelle" maxLength={150} aria-label={`Élément ${i + 1}`} placeholder="Gilets jaunes, attestation…" />
          <button
            type="button"
            onClick={() => retirer(ligne.cle)}
            aria-label={`Retirer l'élément ${i + 1}`}
            disabled={lignes.length === 1}
            className="flex size-11 items-center justify-center rounded-xl text-muted hover:bg-off-soft disabled:opacity-40"
          >
            <X className="size-5" aria-hidden />
          </button>
          <div className="col-span-2 grid grid-cols-2 gap-2">
            <select name="a_prevoir_type" aria-label={`Type de l'élément ${i + 1}`} defaultValue="materiel" className={cx(fieldClasses, "border-line-strong")}>
              <option value="materiel">Matériel</option>
              <option value="document">Document</option>
            </select>
            <Input name="a_prevoir_quantite" type="number" min={1} max={999} inputMode="numeric" aria-label={`Quantité de l'élément ${i + 1} (facultatif)`} placeholder="Quantité" />
          </div>
        </div>
      ))}
      {lignes.length < 30 && (
        <button type="button" onClick={ajouter} className="flex min-h-11 items-center gap-2 self-start rounded-xl px-2 font-bold text-brand-700 hover:bg-brand-50">
          <Plus className="size-5" aria-hidden />
          Ajouter une ligne
        </button>
      )}
    </fieldset>
  );
}
