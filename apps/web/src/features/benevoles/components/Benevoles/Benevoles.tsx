import { ChevronRight, UserPlus, Users } from "lucide-react";
import { EmptyState } from "@/components/data/EmptyState";
import { EnTetePage } from "@/components/layout/EnTetePage";
import { OngletsLiens } from "@/components/layout/OngletsLiens";
import { LienVue } from "@/components/layout/Vue";
import { buttonClasses } from "@/components/ui/Button/Button";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { GroupesListe } from "@/features/planning/components/GroupesListe";
import { assoCourante, ROLES } from "@/features/structure/mes-structures";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

type Membre = {
  id: string;
  statut: "actif" | "suspendu" | "parti";
  role_code: string;
  role_libelle: string;
  nom: string | null;
  prenom: string | null;
  email: string;
};

export type VueBenevoles = "membres" | "equipes";

const TONS: Record<string, BadgeTone> = { dirigeant: "brand", responsable: "maybe", benevole: "neutral" };

const ONGLETS = [
  { cle: "membres", label: "Membres", href: "/benevoles" },
  { cle: "equipes", label: "Équipes", href: "/benevoles?vue=equipes" },
];

const nomComplet = (m: Membre) => [m.prenom, m.nom].filter(Boolean).join(" ") || m.email;

/** Maquette Bénévoles : la liste des membres, et les équipes pour le dirigeant. Partagé bureau et mobile. */
export async function Benevoles({ vue }: { vue: VueBenevoles }) {
  const [{ courante }, membres] = await Promise.all([
    assoCourante(),
    apiFetch<Membre[]>("/membres", { jeton: await jetonAcces(), structureId: await structureCourante() }),
  ]);
  const dirigeant = courante?.role_code === "dirigeant";
  const encadrant = dirigeant || courante?.role_code === "responsable";
  const presents = membres.filter((m) => m.statut !== "parti").sort((a, b) => nomComplet(a).localeCompare(nomComplet(b), "fr"));
  const affichee = dirigeant ? vue : "membres";

  return (
    <>
      <EnTetePage
        titre="Bénévoles"
        info={`${presents.length} membre${presents.length > 1 ? "s" : ""}`}
        action={
          encadrant && (
            <LienVue href="/benevoles/inviter" className={buttonClasses("primary", "md")}>
              <UserPlus className="size-5" aria-hidden />
              Inviter
            </LienVue>
          )
        }
      />
      {dirigeant && <OngletsLiens onglets={ONGLETS} actif={affichee} label="Affichage" />}

      {affichee === "equipes" ? (
        <GroupesListe sansEnTete />
      ) : presents.length === 0 ? (
        <EmptyState icon={Users} title="Aucun membre" text="Les bénévoles apparaîtront ici dès qu'ils rejoindront l'asso." />
      ) : (
        <ul className="flex flex-col overflow-hidden rounded-2xl border border-line bg-card">
          {presents.map((m, i) => (
            <li key={m.id} className={i > 0 ? "border-t border-line" : ""}>
              <LienVue href={`/benevoles/${m.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-brand-50">
              <Avatar name={nomComplet(m)} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-bold text-ink">{nomComplet(m)}</p>
                <p className="truncate text-[13px] text-muted">{m.email}</p>
              </div>
              {m.statut === "suspendu" && <Badge tone="danger">Suspendu</Badge>}
              <Badge tone={TONS[m.role_code] ?? "neutral"}>{ROLES[m.role_code] ?? m.role_libelle}</Badge>
              <ChevronRight className="size-5 flex-none text-muted" aria-hidden />
              </LienVue>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export const lireVueBenevoles = (v: string | string[] | undefined): VueBenevoles => (v === "equipes" ? "equipes" : "membres");
