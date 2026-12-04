import { formatLong } from "@/lib/dates";
import type { StatutDispo } from "./ChoixDispo";

export type DispoEquipe = { membre_id: string; jour: string; statut: StatutDispo };

/** Pour le dirigeant : combien de oui, peut-être et non pour chaque jour d'événement de la semaine. */
export function VueEquipe({ jours, dispos }: { jours: string[]; dispos: DispoEquipe[] }) {
  const compte = (jour: string, statut: StatutDispo) => dispos.filter((d) => d.jour === jour && d.statut === statut).length;

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-[15px] font-bold text-muted">Réponses de l&apos;équipe</h2>
      <ul className="rounded-2xl border border-line bg-card px-3 [&>li+li]:border-t [&>li+li]:border-line">
        {jours.map((jour) => (
          <li key={jour} className="flex flex-wrap items-center justify-between gap-2 py-3 text-[15px]">
            <span className="capitalize text-ink">{formatLong(jour)}</span>
            <span className="font-bold text-ink tabular-nums">
              {compte(jour, "dispo")} oui · {compte(jour, "peut_etre")} peut-être · {compte(jour, "non")} non
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
