import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/data/EmptyState";
import { PageHeader } from "@/components/layout/PageHeader";
import { participerAction } from "@/features/planning/actions";
import { apiFetch } from "@/lib/api";
import { formatLong } from "@/lib/dates";
import { jetonAcces, structureCourante } from "@/lib/session";

type Evenement = {
  id: string;
  titre: string;
  debut: string;
  fin: string;
  lieu_nom: string | null;
  inscrits: number;
};

/** Liste des événements à venir, avec inscription en un geste. Partagée bureau/mobile. */
export async function AgendaListe() {
  const evenements = await apiFetch<Evenement[]>(`/evenements?du=${new Date().toISOString()}`, {
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  });

  return (
    <>
      <PageHeader title="Agenda" subtitle="Les événements à venir." />
      {evenements.length === 0 ? (
        <EmptyState icon={CalendarDays} title="Rien de prévu" text="Aucun événement à venir pour l'instant." />
      ) : (
        <ul className="flex flex-col gap-3">
          {evenements.map((e) => (
            <li key={e.id}>
              <Card className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{e.titre}</p>
                  <p className="text-sm text-muted">
                    {formatLong(e.debut.slice(0, 10))}
                    {e.lieu_nom && ` · ${e.lieu_nom}`} · {e.inscrits} inscrit{e.inscrits > 1 ? "s" : ""}
                  </p>
                </div>
                <form action={participerAction} className="flex gap-2">
                  <input type="hidden" name="evenement_id" value={e.id} />
                  <Button type="submit" name="statut" value="inscrit" variant="primary" size="sm">
                    Je participe
                  </Button>
                  <Button type="submit" name="statut" value="desiste" variant="ghost" size="sm">
                    Je me désiste
                  </Button>
                </form>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
