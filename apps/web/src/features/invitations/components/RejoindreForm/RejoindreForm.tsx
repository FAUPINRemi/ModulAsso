"use client";

import { useActionState } from "react";
import { FormField } from "@/components/forms/FormField";
import { PasswordInput } from "@/components/forms/PasswordInput";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { accepterInvitationAction, seConnecterPourRejoindreAction, type EtatRejoindre } from "@/features/invitations/actions";

const ETAT_INITIAL: EtatRejoindre = {};

type Props = { s: string; t: string; nomAsso: string; connecte: boolean; emailInvite: string | null };

/** Connecté : un seul bouton. Sinon : créer son compte, ou se connecter puis revenir. */
export function RejoindreForm({ s, t, nomAsso, connecte, emailInvite }: Props) {
  const [etat, action, enCours] = useActionState(accepterInvitationAction, ETAT_INITIAL);

  return (
    <div className="flex flex-col gap-4">
      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="s" value={s} />
        <input type="hidden" name="t" value={t} />
        {!connecte && (
          <>
            <h2 className="text-[15px] font-bold text-muted">Créer mon compte</h2>
            <FormField label="Prénom et nom">
              {(field) => <Input {...field} name="nom_complet" autoComplete="name" required minLength={2} />}
            </FormField>
            <FormField label="E-mail">
              {(field) => (
                <Input
                  {...field}
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  defaultValue={emailInvite ?? ""}
                  readOnly={emailInvite !== null}
                />
              )}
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
          Rejoindre {nomAsso}
        </Button>
      </form>

      {!connecte && (
        <form action={seConnecterPourRejoindreAction}>
          <input type="hidden" name="s" value={s} />
          <input type="hidden" name="t" value={t} />
          <Button type="submit" variant="secondary" size="lg" full>
            J&apos;ai déjà un compte
          </Button>
        </form>
      )}
    </div>
  );
}
