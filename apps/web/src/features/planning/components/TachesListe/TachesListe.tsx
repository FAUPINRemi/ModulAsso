import { ListTodo } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/data/EmptyState";
import { FormField } from "@/components/forms/FormField";
import { PageHeader } from "@/components/layout/PageHeader";
import { basculerTacheAction, creerTacheAction, supprimerTacheAction } from "@/features/planning/taches-actions";
import { apiFetch } from "@/lib/api";
import { cx } from "@/lib/cx";
import { estDirigeant } from "@/lib/role";
import { jetonAcces, structureCourante } from "@/lib/session";

type Tache = { id: string; titre: string; faite_le: string | null };

/** Liste des tâches à faire, avec coche et création rapide. Partagée bureau/mobile. */
export async function TachesListe() {
  const jeton = await jetonAcces();
  const structureId = await structureCourante();
  const [taches, dirigeant] = await Promise.all([
    apiFetch<Tache[]>("/taches", { jeton, structureId }),
    estDirigeant(),
  ]);

  return (
    <>
      <PageHeader title="Tâches" subtitle="Ce qu'il reste à faire." />

      <Card className="mb-4">
        <form action={creerTacheAction} className="flex items-end gap-2">
          <div className="flex-1">
            <FormField label="Nouvelle tâche">
              {(field) => <input {...field} name="titre" required className="w-full rounded-xl border border-line px-3 py-2.5 text-sm" />}
            </FormField>
          </div>
          <Button type="submit" size="md">
            Ajouter
          </Button>
        </form>
      </Card>

      {taches.length === 0 ? (
        <EmptyState icon={ListTodo} title="Rien à faire" text="Aucune tâche pour l'instant." />
      ) : (
        <ul className="flex flex-col gap-2">
          {taches.map((t) => (
            <li key={t.id}>
              <Card className="flex flex-wrap items-center justify-between gap-3">
                <form action={basculerTacheAction} className="flex items-center gap-3">
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="faite" value={t.faite_le ? "1" : "0"} />
                  <button type="submit" className={cx("font-semibold", t.faite_le && "text-muted line-through")}>
                    {t.titre}
                  </button>
                </form>
                {dirigeant && (
                  <form action={supprimerTacheAction}>
                    <input type="hidden" name="id" value={t.id} />
                    <Button type="submit" variant="danger" size="sm">
                      Supprimer
                    </Button>
                  </form>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
