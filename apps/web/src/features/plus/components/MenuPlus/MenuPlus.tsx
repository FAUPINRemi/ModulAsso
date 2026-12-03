import { AlarmClock, Briefcase, ChevronRight, FileText, LayoutGrid, Package, SlidersHorizontal, Upload, User, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { assoCourante } from "@/features/structure/mes-structures";
import { etatModules, moduleVisible } from "@/lib/modules";

type Entree = { href: string; nom: string; info: string; icone: LucideIcon; module?: string; encadrant?: boolean };

const SECTIONS: { titre: string; entrees: Entree[] }[] = [
  {
    titre: "Gérer l'asso",
    entrees: [
      { href: "/m/benevoles", nom: "Bénévoles et équipes", info: "Membres, rôles et équipes", icone: Users },
      { href: "/m/rappels", nom: "Rappels", info: "Formations, contrôles, péremptions", icone: AlarmClock, module: "echeances" },
      { href: "/m/stock", nom: "Stock", info: "Produits et quantités", icone: Package, module: "stock" },
      { href: "/m/materiel", nom: "Matériel", info: "Qui a quoi, prêts et retours", icone: Briefcase, module: "materiel" },
      { href: "/m/documents", nom: "Documents", info: "Statuts, assurances, factures", icone: FileText },
    ],
  },
  {
    titre: "Réglages de l'asso",
    entrees: [
      { href: "/m/modules", nom: "Modules", info: "Choisir ce qui est utilisé", icone: LayoutGrid, encadrant: true },
      { href: "/m/importer", nom: "Importer un fichier", info: "Excel, CSV ou Google Sheets", icone: Upload, encadrant: true },
      { href: "/m/personnaliser", nom: "Modifier l'accueil", info: "Blocs et ordre", icone: SlidersHorizontal },
    ],
  },
  { titre: "Mon compte", entrees: [{ href: "/m/profil", nom: "Mon profil", info: "Notifications, affichage, mes données", icone: User }] },
];

/** Maquette M-Plus : tout ce qui n'a pas sa place dans la barre du bas. */
export async function MenuPlus() {
  const [{ courante }, modules] = await Promise.all([assoCourante(), etatModules()]);
  const encadrant = courante?.role_code === "dirigeant" || courante?.role_code === "responsable";

  return (
    <div className="flex flex-col gap-3.5">
      <header>
        <p className="text-[13px] text-muted">{courante?.nom}</p>
        <h1 className="text-2xl leading-tight font-bold text-ink">Plus</h1>
      </header>
      {SECTIONS.map((s) => {
        const entrees = s.entrees.filter((e) => moduleVisible(modules, e.module) && (!e.encadrant || encadrant));
        if (entrees.length === 0) return null;
        return (
          <section key={s.titre} className="flex flex-col gap-2">
            <h2 className="text-[15px] font-bold text-muted">{s.titre}</h2>
            <ul className="overflow-hidden rounded-2xl border border-line bg-card [&>li+li]:border-t [&>li+li]:border-line">
              {entrees.map((e) => (
                <li key={e.href}>
                  <Link href={e.href} className="flex min-h-[58px] items-center gap-3 px-3.5 py-1 hover:bg-brand-50">
                    <span aria-hidden className="flex size-[38px] flex-none items-center justify-center rounded-[11px] bg-brand-50 text-brand-700">
                      <e.icone className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold text-ink">{e.nom}</span>
                      <span className="block text-sm text-muted">{e.info}</span>
                    </span>
                    <ChevronRight className="size-[18px] text-muted" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
