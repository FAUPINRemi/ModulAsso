"use client";

import { usePathname } from "next/navigation";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { creerConversationAction, type EtatNouvelle } from "@/features/messagerie/actions";
import type { MembreChoix } from "@/features/messagerie/donnees";
import { nomPersonne } from "@/features/messagerie/types";

/** Nom, puis toute l'asso ou des personnes choisies. Une seule action : « Créer la conversation ». */
export function NouvelleConversationForm({ membres }: { membres: MembreChoix[] }) {
  const [etat, action, envoi] = useActionState<EtatNouvelle, FormData>(creerConversationAction, {});
  const [touteAsso, setTouteAsso] = useState(false);
  const mobile = usePathname().startsWith("/m");

  return (
    <form action={action} className="flex max-w-xl flex-col gap-5">
      <input type="hidden" name="vue" value={mobile ? "mobile" : "bureau"} />

      <label className="flex flex-col gap-1.5">
        <span className="text-[15px] font-bold text-ink">Nom de la conversation</span>
        <input
          name="nom"
          required
          minLength={2}
          maxLength={150}
          placeholder="Équipe buvette"
          className="min-h-12 rounded-xl border border-line bg-card px-4 text-base text-ink placeholder:text-muted focus:border-brand-600 focus:outline-none"
        />
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-[15px] font-bold text-ink">Avec qui ?</legend>
        <label className="flex min-h-12 items-center gap-3 rounded-xl border border-line bg-card px-4 text-base text-ink">
          <input type="checkbox" name="toute_asso" value="oui" checked={touteAsso} onChange={(e) => setTouteAsso(e.target.checked)} className="size-5 accent-brand-600" />
          Toute l&apos;asso
        </label>
        {!touteAsso && (
          <div className="overflow-hidden rounded-xl border border-line bg-card [&>*+*]:border-t [&>*+*]:border-line">
            {membres.length === 0 && <p className="px-4 py-3 text-[15px] text-muted">Personne d&apos;autre dans l&apos;asso pour l&apos;instant.</p>}
            {membres.map((m) => (
              <label key={m.id} className="flex min-h-12 items-center gap-3 px-4 text-base text-ink hover:bg-brand-50">
                <input type="checkbox" name="participant_ids" value={m.id} className="size-5 accent-brand-600" />
                {nomPersonne(m)}
              </label>
            ))}
          </div>
        )}
      </fieldset>

      {etat.erreur && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-[15px] font-bold text-danger-strong">
          {etat.erreur}
        </p>
      )}

      <Button type="submit" size="lg" disabled={envoi} className="self-start">
        {envoi ? "Création…" : "Créer la conversation"}
      </Button>
    </form>
  );
}
