"use client";

import { useActionState } from "react";
import { connecterAction, type EtatConnexion } from "@/features/auth/actions";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { FormField } from "@/components/forms/FormField";
import { PasswordInput } from "@/components/forms/PasswordInput";

const ETAT_INITIAL: EtatConnexion = {};

export function ConnexionForm() {
  const [etat, action, enCours] = useActionState(connecterAction, ETAT_INITIAL);

  return (
    <form action={action} className="flex flex-col gap-4">
      <FormField label="Email" error={etat.erreur ? " " : undefined}>
        {(field) => <Input {...field} name="email" type="email" autoComplete="email" required />}
      </FormField>
      <FormField label="Mot de passe" error={etat.erreur}>
        {(field) => <PasswordInput {...field} name="mot_de_passe" autoComplete="current-password" required />}
      </FormField>
      <Button type="submit" size="lg" full loading={enCours}>
        Se connecter
      </Button>
    </form>
  );
}
