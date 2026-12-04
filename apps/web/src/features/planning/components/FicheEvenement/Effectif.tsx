import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { modifierNbPersonnesAction } from "@/features/planning/a-prevoir-actions";
import { cx } from "@/lib/cx";

type Props = {
  evenementId: string;
  inscrits: number;
  nbPersonnes: number | null;
  disponibles: number;
  encadrant: boolean;
};

/** Maquette M-Evenement : « 4 / 6 », il manque 2 personnes. L'encadrant règle le nombre attendu (facultatif). */
export function Effectif({ evenementId, inscrits, nbPersonnes, disponibles, encadrant }: Props) {
  const manque = nbPersonnes === null ? 0 : Math.max(nbPersonnes - inscrits, 0);
  const pourcent = nbPersonnes ? Math.min(Math.round((inscrits / nbPersonnes) * 100), 100) : 0;

  return (
    <section aria-label="Personnes attendues" className="flex flex-col gap-2 rounded-2xl border border-line bg-card p-4">
      {nbPersonnes !== null && (
        <>
          <div className="flex items-center gap-3">
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-off-soft" aria-hidden>
              <div className={cx("h-full rounded-full", manque > 0 ? "bg-maybe-strong" : "bg-ok-strong")} style={{ width: `${pourcent}%` }} />
            </div>
            <p className="text-[15px] font-bold text-ink tabular-nums">
              {inscrits} / {nbPersonnes}
            </p>
          </div>
          <p className={cx("text-[15px] font-bold", manque > 0 ? "text-maybe-strong" : "text-ok-strong")}>
            {manque > 0 ? `Il manque ${manque} personne${manque > 1 ? "s" : ""}` : "C'est complet"}
          </p>
        </>
      )}
      {encadrant && disponibles > 0 && (
        <p className="text-sm text-muted">
          {disponibles} personne{disponibles > 1 ? "s" : ""} disponible{disponibles > 1 ? "s" : ""} ce jour-là{" "}
          {disponibles > 1 ? "ne sont" : "n'est"} pas encore inscrite{disponibles > 1 ? "s" : ""}.
        </p>
      )}
      {encadrant && (
        <details className="[&[open]>summary]:mb-2">
          <summary className="flex min-h-11 cursor-pointer items-center text-[15px] font-bold text-brand-700">
            {nbPersonnes === null ? "Indiquer combien de personnes il faut" : "Changer le nombre de personnes"}
          </summary>
          <form action={modifierNbPersonnesAction} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="evenement_id" value={evenementId} />
            <label className="flex flex-col gap-1 text-sm font-semibold text-ink">
              Personnes attendues (vide = peu importe)
              <Input name="nb_personnes" type="number" min={1} max={999} inputMode="numeric" defaultValue={nbPersonnes ?? ""} className="max-w-32" />
            </label>
            <Button type="submit" variant="secondary">
              Enregistrer
            </Button>
          </form>
        </details>
      )}
    </section>
  );
}
