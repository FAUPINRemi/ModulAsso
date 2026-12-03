"use client";

import { useActionState } from "react";
import { Check } from "lucide-react";
import { demanderStructureAction, type EtatDemande } from "@/features/structure/demande-actions";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/Button/ButtonLink";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { FormField } from "@/components/forms/FormField";
import { PasswordInput } from "@/components/forms/PasswordInput";

const ETAT_INITIAL: EtatDemande = {};

function Section({ children }: { children: string }) {
  return <h2 className="mt-1.5 text-[15px] font-bold text-muted">{children}</h2>;
}

/** Maquette M-CreerAsso. "connecte" masque la partie « Vous » : le compte existe déjà. */
export function CreerAssoForm({ connecte }: { connecte: boolean }) {
  const [etat, action, enCours] = useActionState(demanderStructureAction, ETAT_INITIAL);

  if (etat.envoyee) {
    return (
      <div className="flex flex-col gap-4 pt-6">
        <span aria-hidden className="flex size-16 items-center justify-center rounded-full bg-ok-soft text-ok-strong">
          <Check className="size-8" strokeWidth={2.4} />
        </span>
        <h2 className="text-2xl font-bold leading-tight text-ink">Demande envoyée</h2>
        <p className="text-muted">
          Nous vérifions votre association sous 48 heures. Vous pourrez alors inviter vos bénévoles.
        </p>
        <ButtonLink href="/" variant="secondary" size="lg" full>
          Revenir à l&apos;accueil
        </ButtonLink>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <p className="-mt-1.5 text-[15px] text-muted">
        Nous vérifions chaque association avant de l&apos;ouvrir. Réponse sous 48 heures.
      </p>

      <Section>L&apos;association</Section>
      <FormField label="Nom">
        {(field) => <Input {...field} name="nom" required minLength={2} maxLength={150} />}
      </FormField>
      <FormField label="Type">
        {({ id, "aria-describedby": decrit }) => (
          <Select id={id} aria-describedby={decrit} name="type" defaultValue="association" required>
            <option value="association">Association</option>
            <option value="club">Club</option>
            <option value="collectif">Collectif</option>
            <option value="autre">Autre</option>
          </Select>
        )}
      </FormField>
      <FormField label="Numéro RNA (facultatif)" hint="Il commence par W. Il accélère la vérification.">
        {(field) => <Input {...field} name="identifiant_officiel" placeholder="W511234567" maxLength={10} />}
      </FormField>

      {!connecte && (
        <>
          <Section>Vous</Section>
          <FormField label="Prénom et nom">
            {(field) => <Input {...field} name="nom_complet" autoComplete="name" required minLength={2} />}
          </FormField>
          <FormField label="E-mail">
            {(field) => <Input {...field} name="email" type="email" autoComplete="email" required />}
          </FormField>
          <FormField label="Mot de passe" hint="10 caractères au moins.">
            {(field) => <PasswordInput {...field} name="mot_de_passe" autoComplete="new-password" required minLength={10} />}
          </FormField>
        </>
      )}

      {etat.erreur && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger-strong">
          {etat.erreur}
        </p>
      )}
      <Button type="submit" size="lg" full loading={enCours}>
        Envoyer la demande
      </Button>
    </form>
  );
}
