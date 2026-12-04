import { Plus } from "lucide-react";
import { EnTetePage } from "@/components/layout/EnTetePage";
import { OngletsLiens } from "@/components/layout/OngletsLiens";
import { LienVue } from "@/components/layout/Vue";
import { buttonClasses } from "@/components/ui/Button/Button";
import { AgendaListe } from "@/features/planning/components/AgendaListe";
import { TachesListe } from "@/features/planning/components/TachesListe";
import { LiaisonGoogle } from "@/features/agenda-google/components/LiaisonGoogle";
import { assoCourante } from "@/features/structure/mes-structures";

export type VueAgenda = "evenements" | "taches";

const ONGLETS = [
  { cle: "evenements", label: "Événements", href: "/agenda" },
  { cle: "taches", label: "Mes tâches", href: "/agenda?vue=taches" },
];

/** Maquette M-Agenda : deux onglets, Événements et Mes tâches. Partagé bureau et mobile. */
export async function Agenda({ vue, google, mobile = false }: { vue: VueAgenda; google?: string; mobile?: boolean }) {
  const { courante } = await assoCourante();
  const encadrant = courante?.role_code === "dirigeant" || courante?.role_code === "responsable";

  return (
    <>
      <EnTetePage
        titre="Agenda"
        niveau={1}
        action={
          encadrant && vue === "evenements" ? (
            <LienVue href="/agenda/nouveau" className={buttonClasses("primary", "md")}>
              <Plus className="size-5" aria-hidden />
              Créer un événement
            </LienVue>
          ) : undefined
        }
      />
      <OngletsLiens onglets={ONGLETS} actif={vue} label="Affichage" />
      {vue === "taches" ? (
        <TachesListe />
      ) : (
        <div className="flex flex-col gap-4">
          <AgendaListe />
          <LiaisonGoogle mobile={mobile} retour={google} />
        </div>
      )}
    </>
  );
}

export const lireVue = (v: string | string[] | undefined): VueAgenda => (v === "taches" ? "taches" : "evenements");
