"use client";

import { Check, Copy, Link2 } from "lucide-react";
import { useActionState, useState } from "react";
import { FormField } from "@/components/forms/FormField";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { creerInvitationAction, type EtatInvitation } from "@/features/invitations/actions";

const ETAT_INITIAL: EtatInvitation = {};

/** Maquette Inviter : e-mail facultatif, rôle, puis un lien à copier et à envoyer. */
export function InviterForm({ dirigeant }: { dirigeant: boolean }) {
  const [etat, action, enCours] = useActionState(creerInvitationAction, ETAT_INITIAL);
  const [copie, setCopie] = useState(false);

  async function copier(lien: string) {
    await navigator.clipboard.writeText(lien).catch(() => {});
    setCopie(true);
    setTimeout(() => setCopie(false), 2000);
  }

  return (
    <div className="flex flex-col gap-4">
      <form action={action} className="flex flex-col gap-4 rounded-2xl border border-line bg-card p-4">
        <FormField label="E-mail (facultatif)" hint="Si vous le donnez, seule cette adresse pourra utiliser le lien.">
          {(field) => <Input {...field} name="email" type="email" autoComplete="off" placeholder="prenom@exemple.fr" />}
        </FormField>
        <FormField label="Rôle">
          {({ id, "aria-describedby": decrit }) => (
            <Select id={id} aria-describedby={decrit} name="role_code" defaultValue="benevole">
              <option value="benevole">Bénévole</option>
              {dirigeant && <option value="responsable">Responsable</option>}
              {dirigeant && <option value="dirigeant">Dirigeant</option>}
            </Select>
          )}
        </FormField>
        {etat.erreur && (
          <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger-strong">
            {etat.erreur}
          </p>
        )}
        <Button type="submit" size="lg" full loading={enCours}>
          <Link2 className="size-5" aria-hidden />
          Créer le lien d&apos;invitation
        </Button>
      </form>

      {etat.lien && (
        <section aria-live="polite" className="flex flex-col gap-3 rounded-2xl border border-ok-strong/30 bg-ok-soft p-4">
          <p className="text-[15px] font-bold text-ok-strong">Lien prêt{etat.email ? ` pour ${etat.email}` : ""}</p>
          <p className="text-[13px] text-ink">Envoyez-le par SMS, e-mail ou messagerie. Il marche 7 jours et une seule fois.</p>
          <input
            readOnly
            value={etat.lien}
            aria-label="Lien d'invitation"
            onFocus={(e) => e.currentTarget.select()}
            className="min-h-11 w-full rounded-xl border border-line-strong bg-card px-3 text-sm text-ink"
          />
          <Button variant="secondary" onClick={() => copier(etat.lien as string)}>
            {copie ? <Check className="size-5" aria-hidden /> : <Copy className="size-5" aria-hidden />}
            {copie ? "Lien copié" : "Copier le lien"}
          </Button>
        </section>
      )}
    </div>
  );
}
