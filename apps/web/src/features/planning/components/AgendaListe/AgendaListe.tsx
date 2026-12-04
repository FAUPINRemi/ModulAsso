import { LienVue } from "@/components/layout/Vue";
import { Badge } from "@/components/ui/Badge";
import { Vide } from "@/features/accueil/components/BlocsAccueil";
import { jeSuisInscrit, jourCourt, numeroJour, plageHoraire, type Evenement } from "@/features/accueil/donnees";
import { participerAction } from "@/features/planning/actions";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

const MOIS = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", month: "long", year: "numeric" });
const moisDe = (iso: string) => {
  const t = MOIS.format(new Date(iso));
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/** Maquette M-Agenda, onglet Événements : les événements à venir groupés par mois, Je viens ou Je ne peux pas. */
export async function AgendaListe() {
  const evenements = await apiFetch<Evenement[]>(`/evenements?du=${encodeURIComponent(new Date().toISOString())}`, {
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  });

  if (evenements.length === 0) {
    return <Vide>Rien de prévu pour l&apos;instant. Les événements de l&apos;asso apparaîtront ici.</Vide>;
  }

  const parMois = new Map<string, Evenement[]>();
  for (const e of evenements) {
    const m = moisDe(e.debut);
    parMois.set(m, [...(parMois.get(m) ?? []), e]);
  }

  return (
    <div className="flex flex-col gap-4">
      {[...parMois].map(([mois, liste]) => (
        <section key={mois} aria-label={mois} className="flex flex-col gap-2">
          <h2 className="text-[15px] font-bold text-muted">{mois}</h2>
          <ul className="rounded-2xl border border-line bg-card [&>li+li]:border-t [&>li+li]:border-line">
            {liste.map((e) => {
              const inscrit = jeSuisInscrit(e);
              const desiste = e.ma_participation === "desiste";
              const n = Number(e.inscrits);
              return (
                <li key={e.id} className="grid grid-cols-[52px_minmax(0,1fr)] gap-3 py-3 pr-3 pl-2">
                  <p className="text-center">
                    <span className="block text-xs font-bold text-muted">{jourCourt(e.debut)}.</span>
                    <span className="block text-[26px] leading-none font-bold text-ink">{numeroJour(e.debut)}</span>
                  </p>
                  <div className="flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-ink">{plageHoraire(e)}</p>
                      {inscrit ? (
                        <Badge tone="ok" className="text-[13px] font-bold">Inscrit</Badge>
                      ) : desiste ? (
                        <Badge tone="neutral" className="text-[13px] font-bold">Pas dispo</Badge>
                      ) : (
                        <Badge tone="maybe" className="text-[13px] font-bold">{e.nb_personnes ? `${n} / ${e.nb_personnes}` : n === 0 ? "Personne d'inscrit" : `${n} inscrit${n > 1 ? "s" : ""}`}</Badge>
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-ink">
                        <LienVue href={`/agenda/${e.id}`} className="hover:text-brand-700 hover:underline">
                          {e.titre}
                        </LienVue>
                      </h3>
                      {e.lieu_nom && <p className="text-sm text-muted">{e.lieu_nom}</p>}
                    </div>
                    {!inscrit && (
                      <form action={participerAction} className="grid grid-cols-2 gap-2">
                        <input type="hidden" name="evenement_id" value={e.id} />
                        <button type="submit" name="statut" value="inscrit" className="min-h-11 rounded-xl bg-brand-600 text-[15px] font-bold text-white hover:bg-brand-700">
                          Je viens
                        </button>
                        <button
                          type="submit"
                          name="statut"
                          value="desiste"
                          aria-pressed={desiste}
                          className="min-h-11 rounded-xl border border-line-strong bg-card text-[15px] font-bold text-ink hover:bg-brand-50"
                        >
                          Je ne peux pas
                        </button>
                      </form>
                    )}
                    {inscrit && (
                      <form action={participerAction}>
                        <input type="hidden" name="evenement_id" value={e.id} />
                        <button type="submit" name="statut" value="desiste" className="min-h-11 text-[15px] font-bold text-brand-700 hover:underline">
                          Je ne peux plus venir
                        </button>
                      </form>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
