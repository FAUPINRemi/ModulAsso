"use client";

import { useActionState } from "react";
import { FormField } from "@/components/forms/FormField";
import { Button } from "@/components/ui/Button";
import { fieldClasses, Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { creerEvenementAction, type EtatEvenement } from "@/features/planning/actions";
import { cx } from "@/lib/cx";
import { APrevoirChamps } from "./APrevoirChamps";

const ETAT_INITIAL: EtatEvenement = {};

/** Maquette Nouvel événement : quoi, quand, où. Le reste (lieu, nombre de personnes, à prévoir) est facultatif. */
export function NouvelEvenementForm({ lieux, aujourdhui }: { lieux: { id: string; nom: string }[]; aujourdhui: string }) {
  const [etat, action, enCours] = useActionState(creerEvenementAction, ETAT_INITIAL);

  return (
    <form action={action} className="flex max-w-xl flex-col gap-4 rounded-2xl border border-line bg-card p-4">
      <FormField label="Titre">
        {(field) => <Input {...field} name="titre" required minLength={2} maxLength={150} placeholder="Collecte au marché" />}
      </FormField>
      <FormField label="Date">
        {(field) => <Input {...field} name="date" type="date" required min={aujourdhui} defaultValue={aujourdhui} />}
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Début">
          {(field) => <Input {...field} name="debut" type="time" required defaultValue="09:00" />}
        </FormField>
        <FormField label="Fin">
          {(field) => <Input {...field} name="fin" type="time" required defaultValue="12:00" />}
        </FormField>
      </div>
      {lieux.length > 0 && (
        <FormField label="Lieu (facultatif)">
          {({ id, "aria-describedby": decrit }) => (
            <Select id={id} aria-describedby={decrit} name="lieu_id" defaultValue="">
              <option value="">Pas de lieu précis</option>
              {lieux.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.nom}
                </option>
              ))}
            </Select>
          )}
        </FormField>
      )}
      <FormField label="Description (facultatif)" hint="Ce qu'il faut savoir : matériel, tenue, point de rendez-vous.">
        {({ id, "aria-describedby": decrit }) => (
          <textarea id={id} aria-describedby={decrit} name="description" rows={3} maxLength={2000} className={cx(fieldClasses, "border-line-strong py-2.5")} />
        )}
      </FormField>
      <FormField label="Nombre de personnes attendues (facultatif)" hint="Laissez vide si peu importe. L'agenda montrera combien il en manque.">
        {(field) => <Input {...field} name="nb_personnes" type="number" min={1} max={999} inputMode="numeric" className="max-w-40" />}
      </FormField>
      <details className="rounded-xl border border-line px-3 py-2 [&[open]>summary]:mb-3">
        <summary className="flex min-h-11 cursor-pointer items-center font-bold text-brand-700">Ajouter du matériel ou un document à prendre</summary>
        <APrevoirChamps />
      </details>
      {etat.erreur && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger-strong">
          {etat.erreur}
        </p>
      )}
      <Button type="submit" size="lg" full loading={enCours}>
        Créer l&apos;événement
      </Button>
    </form>
  );
}
