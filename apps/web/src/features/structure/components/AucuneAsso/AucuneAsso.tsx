import { redirect } from "next/navigation";
import { Building2, Users } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button/ButtonLink";
import { Card, CardTitle } from "@/components/ui/Card";
import { DeconnexionBouton } from "@/features/auth/components/DeconnexionBouton";
import { estOuverte, mesStructures, type MaStructure } from "@/features/structure/mes-structures";

const STATUTS: Partial<Record<MaStructure["statut_structure"], { libelle: string; ton: BadgeTone }>> = {
  en_attente: { libelle: "En cours de validation", ton: "maybe" },
  refusee: { libelle: "Refusée", ton: "danger" },
  suspendue: { libelle: "Suspendue", ton: "warn" },
};

/** Maquette M-AucuneAsso : connecté, mais aucune association ouverte. */
export async function AucuneAsso() {
  const structures = await mesStructures();
  if (structures.some(estOuverte)) redirect("/choisir-structure");
  const demandes = structures.filter((s) => s.statut_structure !== "active");

  return (
    <div className="flex flex-col gap-4">
      <div className="text-center">
        <Building2 className="mx-auto size-10 text-brand-700" aria-hidden />
        <h1 className="mt-2 text-2xl font-bold text-ink">Aucune association</h1>
        <p className="mt-1 text-muted">Votre compte n&apos;est rattaché à aucune association ouverte.</p>
      </div>

      {demandes.length > 0 && (
        <Card className="flex flex-col gap-3">
          <CardTitle>Vos demandes</CardTitle>
          <ul className="flex flex-col gap-2">
            {demandes.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-2">
                <span className="font-medium text-ink">{s.nom}</span>
                {STATUTS[s.statut_structure] && (
                  <Badge tone={STATUTS[s.statut_structure]!.ton}>{STATUTS[s.statut_structure]!.libelle}</Badge>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="flex items-start gap-3">
        <Users className="mt-0.5 size-6 shrink-0 text-brand-700" aria-hidden />
        <div>
          <p className="font-semibold text-ink">Vous êtes bénévole ?</p>
          <p className="text-sm text-muted">Demandez une invitation au responsable de votre association.</p>
        </div>
      </Card>

      <ButtonLink href="/creer-mon-asso" size="lg" full>
        Créer mon association
      </ButtonLink>
      <DeconnexionBouton />
    </div>
  );
}
