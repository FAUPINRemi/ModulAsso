"use client";

import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import { demanderStructureAction, type EtatDemande } from "@/features/structure/demande-actions";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/Button/ButtonLink";
import { Card, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { FormField } from "@/components/forms/FormField";
import { PasswordInput } from "@/components/forms/PasswordInput";

const ETAT_INITIAL: EtatDemande = {};

/** Maquette M-CreerAsso. "connecte" masque la partie "Vous" : le compte existe déjà. */
export function CreerAssoForm({ connecte }: { connecte: boolean }) {
  const [etat, action, enCours] = useActionState(demanderStructureAction, ETAT_INITIAL);

  if (etat.envoyee) {
    return (
      <Card className="flex flex-col items-center gap-3 text-center">
        <CheckCircle2 className="size-12 text-ok-strong" aria-hidden />
        <CardTitle>Demande envoyée</CardTitle>
        <p className="text-muted">
          Nous vérifions votre association. Vous recevrez un e-mail dès qu&apos;elle sera ouverte.
        </p>
        <ButtonLink href="/" variant="secondary" full>
          Continuer
        </ButtonLink>
      </Card>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4">
        <CardTitle>Votre association</CardTitle>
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
        <FormField label="Numéro RNA" hint="Facultatif. W suivi de 9 chiffres.">
          {(field) => <Input {...field} name="identifiant_officiel" placeholder="W123456789" maxLength={10} />}
        </FormField>
      </Card>

      {!connecte && (
        <Card className="flex flex-col gap-4">
          <CardTitle>Vous</CardTitle>
          <FormField label="Prénom et nom">
            {(field) => <Input {...field} name="nom_complet" autoComplete="name" required minLength={2} />}
          </FormField>
          <FormField label="E-mail">
            {(field) => <Input {...field} name="email" type="email" autoComplete="email" required />}
          </FormField>
          <FormField label="Mot de passe" hint="10 caractères minimum.">
            {(field) => <PasswordInput {...field} name="mot_de_passe" autoComplete="new-password" required minLength={10} />}
          </FormField>
        </Card>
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
