import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { TempsReel } from "@/components/feedback/TempsReel";
import { BureauShell } from "@/components/layout/BureauShell";
import { Sidebar, type SidebarLien } from "@/components/layout/Sidebar";
import { ChangerAssoServeur } from "@/features/structure/components/ChangerAsso";
import { assoCourante, ROLES } from "@/features/structure/mes-structures";
import { compteurs } from "@/lib/compteurs";
import { etatModules, moduleVisible } from "@/lib/modules";
import { lireMoi, nomAffiche } from "@/lib/moi";
import { structureCourante } from "@/lib/session";

type Lien = SidebarLien & { module?: string };

// Maquette B-Tableau. « Disponibilités » est ajouté sous Agenda : la maquette bureau n'y donne pas accès.
const LIENS: Lien[] = [
  { href: "/tableau-de-bord", label: "Accueil", icone: "accueil", prefixes: ["/notifications", "/personnaliser"] },
  { href: "/agenda", label: "Agenda", icone: "agenda", module: "planning", prefixes: ["/taches"] },
  { href: "/dispos", label: "Disponibilités", icone: "dispos", module: "planning" },
  { href: "/benevoles", label: "Bénévoles", icone: "benevoles", prefixes: ["/groupes"] },
  { href: "/messagerie", label: "Messagerie", icone: "messagerie", module: "messagerie" },
  { href: "/rappels", label: "Rappels", icone: "rappels", module: "echeances" },
  { href: "/stock", label: "Stock", icone: "stock", module: "stock" },
  { href: "/materiel", label: "Matériel", icone: "materiel", module: "materiel" },
  { href: "/documents", label: "Documents", icone: "documents" },
];

const REGLAGES: Lien[] = [
  { href: "/modules", label: "Modules", icone: "modules" },
  { href: "/importer", label: "Importer", icone: "importer" },
];

export default async function BureauLayout({ children }: { children: ReactNode }) {
  if (!(await structureCourante())) {
    redirect("/choisir-structure");
  }

  const [{ courante }, modules, moi, nonLus] = await Promise.all([
    assoCourante(),
    etatModules(),
    lireMoi(),
    compteurs(),
  ]);
  const encadrant = courante?.role_code === "dirigeant" || courante?.role_code === "responsable";
  const visibles = (l: Lien[]) => l.filter((i) => moduleVisible(modules, i.module));
  const liens = visibles(LIENS).map((l) => (l.href === "/messagerie" ? { ...l, pastille: nonLus.messages } : l));

  return (
    <BureauShell
      navigation={
        <Sidebar
          selecteur={<ChangerAssoServeur variante="bureau" />}
          liens={liens}
          reglages={encadrant ? visibles(REGLAGES) : []}
          personne={{ nom: nomAffiche(moi), role: courante ? (ROLES[courante.role_code] ?? courante.role_code) : "" }}
        />
      }
    >
      <TempsReel />
      {children}
    </BureauShell>
  );
}
