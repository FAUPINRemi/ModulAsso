import { ChevronLeft, ChevronRight } from "lucide-react";
import { EnTetePage } from "@/components/layout/EnTetePage";
import { LienVue } from "@/components/layout/Vue";
import { Vide } from "@/features/accueil/components/BlocsAccueil";
import { evenementsEntre, jourParis, plageHoraire, type Evenement } from "@/features/accueil/donnees";
import { assoCourante } from "@/features/structure/mes-structures";
import { apiFetch } from "@/lib/api";
import { addDays, formatDayNumber, formatDayShort, formatLong, fromISODate, startOfWeek } from "@/lib/dates";
import { parisVersIso } from "@/lib/heure-paris";
import { jetonAcces, structureCourante } from "@/lib/session";
import { ChoixDispo, type StatutDispo } from "./ChoixDispo";
import { VueEquipe, type DispoEquipe } from "./VueEquipe";

const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const MOIS = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric", month: "long" });

/** Lundi de la semaine demandée (?semaine=AAAA-MM-JJ), sinon celle d'aujourd'hui à Paris. */
export const lundiDe = (semaine: string | undefined) => startOfWeek(semaine && JOUR.test(semaine) ? semaine : jourParis(new Date()));

/**
 * Maquette M-Dispos, limitée aux jours où l'asso a prévu quelque chose : on ne demande pas
 * ses disponibilités pour un jour sans événement. Le dirigeant voit aussi les réponses de l'équipe.
 */
export async function DispoSemaine({ lundi }: { lundi: string }) {
  const dimanche = addDays(lundi, 6);
  const options = { jeton: await jetonAcces(), structureId: await structureCourante() };
  const [evenements, mesDispos, { courante }] = await Promise.all([
    evenementsEntre(parisVersIso(lundi, "00:00") ?? lundi, parisVersIso(dimanche, "23:59") ?? dimanche),
    apiFetch<{ jour: string; statut: StatutDispo }[]>(`/disponibilites/moi?du=${lundi}&au=${dimanche}`, options),
    assoCourante(),
  ]);
  const dirigeant = courante?.role_code === "dirigeant";

  const parJour = new Map<string, Evenement[]>();
  for (const e of evenements) {
    const jour = jourParis(e.debut);
    parJour.set(jour, [...(parJour.get(jour) ?? []), e]);
  }
  const jours = [...parJour.keys()].sort();
  const statuts = new Map(mesDispos.map((d) => [d.jour, d.statut]));
  const equipe = dirigeant && jours.length > 0 ? await apiFetch<DispoEquipe[]>(`/disponibilites?du=${lundi}&au=${dimanche}`, options) : [];

  return (
    <div className="flex max-w-xl flex-col gap-4">
      <EnTetePage titre="Mes disponibilités" niveau={1} info="Dites si vous pouvez venir les jours où l'asso a prévu quelque chose. Les responsables le voient tout de suite." />

      <nav aria-label="Semaine" className="flex items-center gap-2">
        <LienVue href={`/dispos?semaine=${addDays(lundi, -7)}`} aria-label="Semaine précédente" className="flex size-11 items-center justify-center rounded-xl border border-line bg-card text-ink hover:bg-brand-50">
          <ChevronLeft className="size-5" aria-hidden />
        </LienVue>
        <p className="flex-1 text-center font-bold text-ink">Semaine du {MOIS.format(fromISODate(lundi))}</p>
        <LienVue href={`/dispos?semaine=${addDays(lundi, 7)}`} aria-label="Semaine suivante" className="flex size-11 items-center justify-center rounded-xl border border-line bg-card text-ink hover:bg-brand-50">
          <ChevronRight className="size-5" aria-hidden />
        </LienVue>
      </nav>

      {jours.length === 0 ? (
        <Vide>Aucun événement cette semaine, rien à répondre. Regardez la semaine suivante.</Vide>
      ) : (
        <ul className="rounded-2xl border border-line bg-card px-3 [&>li+li]:border-t [&>li+li]:border-line">
          {jours.map((jour) => (
            <li key={jour} className="flex flex-col gap-2 py-3">
              <div className="flex items-start gap-3">
                <p className="w-12 flex-none">
                  <span className="block text-[13px] text-muted capitalize">{formatDayShort(jour)}.</span>
                  <span className="block text-xl leading-tight font-bold text-ink">{formatDayNumber(jour)}</span>
                </p>
                <ul className="min-w-0 flex-1">
                  {parJour.get(jour)!.map((e) => (
                    <li key={e.id} className="text-[15px]">
                      <LienVue href={`/agenda/${e.id}`} className="font-bold text-ink hover:text-brand-700 hover:underline">{e.titre}</LienVue>
                      <span className="text-muted"> · {plageHoraire(e)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <ChoixDispo jour={jour} statut={statuts.get(jour)} libelle={formatLong(jour)} />
            </li>
          ))}
        </ul>
      )}

      {dirigeant && jours.length > 0 && <VueEquipe jours={jours} dispos={equipe} />}
    </div>
  );
}
