import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { PageHeader } from "@/components/layout/PageHeader";
import { definirDisponibiliteAction } from "@/features/planning/disponibilites-actions";
import { apiFetch } from "@/lib/api";
import { addDays, formatLong, todayISO } from "@/lib/dates";
import { estDirigeant } from "@/lib/role";
import { jetonAcces, structureCourante } from "@/lib/session";

type Dispo = { jour: string; statut: "dispo" | "peut_etre" | "non" };
type DispoEquipe = Dispo & { membre_id: string };

const CHOIX: { statut: Dispo["statut"]; label: string; actif: string }[] = [
  { statut: "dispo", label: "Dispo", actif: "bg-brand-600 text-white border-brand-600" },
  { statut: "peut_etre", label: "Peut-être", actif: "bg-maybe-soft text-maybe-strong border-maybe-strong" },
  { statut: "non", label: "Non", actif: "bg-off-soft text-off-strong border-off-strong" },
];

/** Mes disponibilités pour les 7 prochains jours, et la vue équipe pour le dirigeant. */
export async function DispoSemaine() {
  const jeton = await jetonAcces();
  const structureId = await structureCourante();
  const du = todayISO();
  const au = addDays(du, 6);

  const [mesDispos, dirigeant] = await Promise.all([
    apiFetch<Dispo[]>(`/disponibilites/moi?du=${du}&au=${au}`, { jeton, structureId }),
    estDirigeant(),
  ]);
  const parJour = new Map(mesDispos.map((d) => [d.jour, d.statut]));

  return (
    <>
      <PageHeader title="Mes disponibilités" subtitle="Dis pour chaque jour si tu peux venir." />
      <ul className="flex flex-col gap-2">
        {Array.from({ length: 7 }, (_, i) => addDays(du, i)).map((jour) => (
          <li key={jour}>
            <Card className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-semibold capitalize">{formatLong(jour)}</p>
              <form action={definirDisponibiliteAction} className="grid grid-cols-3 gap-2">
                <input type="hidden" name="jour" value={jour} />
                {CHOIX.map((c) => (
                  <Button
                    key={c.statut}
                    type="submit"
                    name="statut"
                    value={c.statut}
                    size="sm"
                    variant="secondary"
                    className={parJour.get(jour) === c.statut ? c.actif : undefined}
                  >
                    {c.label}
                  </Button>
                ))}
              </form>
            </Card>
          </li>
        ))}
      </ul>

      {dirigeant && <VueEquipe du={du} au={au} />}
    </>
  );
}

async function VueEquipe({ du, au }: { du: string; au: string }) {
  const dispos = await apiFetch<DispoEquipe[]>(`/disponibilites?du=${du}&au=${au}`, {
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  });

  const parJour = new Map<string, Record<Dispo["statut"], number>>();
  for (const d of dispos) {
    const compte = parJour.get(d.jour) ?? { dispo: 0, peut_etre: 0, non: 0 };
    compte[d.statut]++;
    parJour.set(d.jour, compte);
  }

  return (
    <section className="mt-8">
      <CardTitle>Disponibilités de l'équipe</CardTitle>
      {parJour.size === 0 ? (
        <p className="mt-2 text-sm text-muted">Personne n'a encore répondu.</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {Array.from(parJour.entries()).map(([jour, compte]) => (
            <li key={jour} className="flex items-center justify-between gap-3 text-sm">
              <span className="capitalize">{formatLong(jour)}</span>
              <span className="font-semibold">
                {compte.dispo} dispo · {compte.peut_etre} peut-être · {compte.non} non
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
