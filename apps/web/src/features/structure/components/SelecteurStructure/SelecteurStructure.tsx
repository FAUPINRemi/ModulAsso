import { redirect } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { choisirStructureAction } from "@/features/structure/actions";
import { estOuverte, mesStructures } from "@/features/structure/mes-structures";

const ROLES: Record<string, string> = { dirigeant: "Dirigeant", responsable: "Responsable", benevole: "Bénévole" };

/** Choix de la structure courante : posé une fois, lu par l'en-tête X-Structure de chaque appel. */
export async function SelecteurStructure() {
  const ouvertes = (await mesStructures()).filter(estOuverte);
  if (ouvertes.length === 0) redirect("/aucune-asso");

  return (
    <Card className="flex flex-col gap-3">
      <CardTitle>Choisissez votre association</CardTitle>
      <ul className="flex flex-col gap-2">
        {ouvertes.map((s) => (
          <li key={s.id}>
            <form action={choisirStructureAction}>
              <input type="hidden" name="structure_id" value={s.id} />
              <Button type="submit" variant="secondary" full className="justify-between">
                <span>{s.nom}</span>
                <span className="text-sm font-normal text-muted">{ROLES[s.role_code] ?? s.role_code}</span>
              </Button>
            </form>
          </li>
        ))}
      </ul>
    </Card>
  );
}
