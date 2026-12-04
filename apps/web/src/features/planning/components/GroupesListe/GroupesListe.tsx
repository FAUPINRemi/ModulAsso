import { Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/data/EmptyState";
import { FormField } from "@/components/forms/FormField";
import { PageHeader } from "@/components/layout/PageHeader";
import { creerGroupeAction, supprimerGroupeAction } from "@/features/planning/groupes-actions";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

type Groupe = { id: string; nom: string; description: string | null; membres: number };

/** Groupes de membres de la structure. Réservé au dirigeant. */
export async function GroupesListe({ sansEnTete = false }: { sansEnTete?: boolean } = {}) {
  const groupes = await apiFetch<Groupe[]>("/groupes", {
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  });

  return (
    <>
      {!sansEnTete && <PageHeader title="Groupes" subtitle="Organise les membres par équipe." />}

      <Card className="mb-4">
        <form action={creerGroupeAction} className="flex items-end gap-2">
          <div className="flex-1">
            <FormField label="Nouveau groupe">
              {(field) => <input {...field} name="nom" required className="w-full rounded-xl border border-line px-3 py-2.5 text-sm" />}
            </FormField>
          </div>
          <Button type="submit" size="md">
            Créer
          </Button>
        </form>
      </Card>

      {groupes.length === 0 ? (
        <EmptyState icon={Users} title="Aucun groupe" text="Crée un groupe pour organiser l'équipe." />
      ) : (
        <ul className="flex flex-col gap-2">
          {groupes.map((g) => (
            <li key={g.id}>
              <Card className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{g.nom}</p>
                  <p className="text-sm text-muted">
                    {g.membres} membre{g.membres > 1 ? "s" : ""}
                  </p>
                </div>
                <form action={supprimerGroupeAction}>
                  <input type="hidden" name="id" value={g.id} />
                  <Button type="submit" variant="danger" size="sm">
                    Supprimer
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
