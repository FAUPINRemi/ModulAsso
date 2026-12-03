import { Building2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { EmptyState } from "@/components/data/EmptyState";
import { choisirStructureAction } from "@/features/structure/actions";
import { apiFetch } from "@/lib/api";
import { jetonAcces } from "@/lib/session";

type Adhesion = { structure_id: string; structure_nom: string; role_code: string; statut: string };
type Export = { adhesions: Adhesion[] };

/** Choix de la structure courante : posé une fois, lu par l'en-tête X-Structure de chaque appel. */
export async function SelecteurStructure() {
  const jeton = await jetonAcces();
  const { adhesions } = await apiFetch<Export>("/moi/export", { jeton });
  const actives = adhesions.filter((a) => a.statut === "actif");

  if (actives.length === 0) {
    return (
      <EmptyState
        icon={Building2}
        title="Pas encore de structure"
        text="Tu n'es membre d'aucune association pour l'instant. Demande une invitation."
      />
    );
  }

  return (
    <Card className="flex flex-col gap-3">
      <CardTitle>Choisis ta structure</CardTitle>
      <ul className="flex flex-col gap-2">
        {actives.map((a) => (
          <li key={a.structure_id}>
            <form action={choisirStructureAction}>
              <input type="hidden" name="structure_id" value={a.structure_id} />
              <Button type="submit" variant="secondary" full className="justify-between">
                {a.structure_nom}
              </Button>
            </form>
          </li>
        ))}
      </ul>
    </Card>
  );
}
