import Link from "next/link";
import { addDays, startOfWeek, weekDays } from "@/lib/dates";
import { cx } from "@/lib/cx";
import { jeSuisInscrit, jourParis, type Evenement } from "@/features/accueil/donnees";

const LETTRES = ["L", "M", "M", "J", "V", "S", "D"];
const NOMS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

/** Maquette Main, « Cette semaine » : 7 jours, un repère plein si je suis inscrit, creux s'il y a un événement. */
export function SemaineBandeau({ evenements, aujourdhui }: { evenements: Evenement[]; aujourdhui: string }) {
  const jours = weekDays(startOfWeek(aujourdhui));

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-7 overflow-hidden rounded-2xl border border-line bg-card">
        {jours.map((jour, i) => {
          const duJour = evenements.filter((e) => jourParis(e.debut) === jour);
          const inscrit = duJour.some(jeSuisInscrit);
          const estAujourdhui = jour === aujourdhui;
          const etat = inscrit ? "vous êtes inscrit" : duJour.length ? "un événement prévu" : "rien de prévu";
          return (
            <Link
              key={jour}
              href="/agenda"
              aria-label={`${NOMS[i]} ${Number(jour.slice(8))}, ${estAujourdhui ? "aujourd'hui, " : ""}${etat}`}
              aria-current={estAujourdhui ? "date" : undefined}
              className={cx(
                "flex flex-col items-center gap-[3px] pt-2 pb-2.5",
                i < 6 && "border-r border-line",
                estAujourdhui && "bg-brand-50 shadow-[inset_0_-3px_0_var(--color-brand-600)]",
              )}
            >
              <span className={cx("text-xs font-bold", estAujourdhui ? "text-brand-700" : "text-muted")}>{LETTRES[i]}</span>
              <span className={cx("text-lg font-bold", estAujourdhui ? "text-brand-700" : "text-ink")}>{Number(jour.slice(8))}</span>
              <span
                aria-hidden
                className={cx("size-2.5", inscrit ? "bg-brand-600" : duJour.length ? "border-2 border-warn-strong" : "")}
              />
            </Link>
          );
        })}
      </div>
      <p className="flex gap-4 text-[13px] text-muted">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 bg-brand-600" />
          Je suis inscrit
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 border-2 border-warn-strong" />
          Événement prévu
        </span>
      </p>
    </div>
  );
}

export const finDeSemaine = (aujourdhui: string) => addDays(startOfWeek(aujourdhui), 7);
