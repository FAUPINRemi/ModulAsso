import { redirect } from "next/navigation";
import { House } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/Button/ButtonLink";
import { deconnecterAction } from "@/features/auth/actions";
import { estOuverte, mesStructures } from "@/features/structure/mes-structures";

/** Maquette M-AucuneAsso : connecté, mais aucune association ouverte. */
export async function AucuneAsso() {
  const structures = await mesStructures();
  if (structures.some(estOuverte)) redirect("/choisir-structure");
  const enAttente = structures.filter((s) => s.statut_structure === "en_attente");

  return (
    <div className="flex flex-1 flex-col gap-[18px] px-6 pt-[72px] pb-7">
      <span aria-hidden className="flex size-16 items-center justify-center rounded-[18px] bg-off-soft text-off-strong">
        <House className="size-8" />
      </span>
      <h1 className="text-[26px] font-bold leading-tight text-ink">Vous ne faites partie d&apos;aucune association</h1>
      <p className="text-muted">
        Votre compte est bien là, mais aucune asso ne vous a encore ajouté, ou vous les avez quittées.
      </p>

      {/* Pas dans la maquette : sans ça, quelqu'un qui vient de demander croirait sa demande perdue. */}
      {enAttente.length > 0 && (
        <div className="flex flex-col gap-1.5 rounded-2xl border border-maybe-strong/30 bg-maybe-soft p-4">
          <p className="font-bold text-ink">Demande en cours de vérification</p>
          <p className="text-[15px] text-muted">
            {enAttente.map((s) => s.nom).join(", ")}. Réponse sous 48 heures.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-1.5 rounded-2xl border border-line p-4">
        <p className="font-bold text-ink">Vous êtes bénévole ?</p>
        <p className="text-[15px] text-muted">
          Demandez au bureau de votre asso un lien d&apos;invitation, puis ouvrez-le sur ce téléphone.
        </p>
      </div>

      <ButtonLink href="/creer-mon-asso" size="lg" full>
        Créer mon association
      </ButtonLink>
      {/* La maquette propose « Mon compte » : l'écran n'existe pas encore, on garde la déconnexion. */}
      <form action={deconnecterAction}>
        <Button type="submit" variant="secondary" size="lg" full>
          Se déconnecter
        </Button>
      </form>
    </div>
  );
}
