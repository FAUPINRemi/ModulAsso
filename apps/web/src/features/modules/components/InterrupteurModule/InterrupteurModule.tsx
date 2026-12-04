"use client";

import { useState, useTransition } from "react";
import { Switch } from "@/components/ui/Switch";
import { basculerModuleAction } from "@/features/modules/actions";

/** Interrupteur d'un module : met à jour tout de suite, revient en arrière si l'API refuse. */
export function InterrupteurModule({ code, nom, actif }: { code: string; nom: string; actif: boolean }) {
  const [etat, setEtat] = useState(actif);
  const [erreur, setErreur] = useState(false);
  const [enCours, demarrer] = useTransition();

  function basculer(valeur: boolean) {
    setEtat(valeur);
    setErreur(false);
    demarrer(async () => {
      const { ok } = await basculerModuleAction(code, valeur);
      if (!ok) {
        setEtat(!valeur);
        setErreur(true);
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Switch checked={etat} onChange={basculer} label={`${etat ? "Couper" : "Activer"} ${nom}`} disabled={enCours} />
      {erreur && (
        <p role="alert" className="text-xs text-danger-strong">
          Échec, réessaie.
        </p>
      )}
    </div>
  );
}
