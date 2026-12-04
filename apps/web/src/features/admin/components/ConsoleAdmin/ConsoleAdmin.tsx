import { Check, X } from "lucide-react";
import type { ReactNode } from "react";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { changerStatutStructureAction } from "@/features/admin/actions";
import { tableauAdmin, type StatutStructure, type StructureAdmin } from "@/features/admin/donnees";

const STATUTS: Record<StatutStructure, { label: string; ton: BadgeTone }> = {
  en_attente: { label: "En attente", ton: "maybe" },
  active: { label: "Ouverte", ton: "ok" },
  refusee: { label: "Refusée", ton: "neutral" },
  suspendue: { label: "Suspendue", ton: "danger" },
};

const TYPES: Record<string, string> = { association: "Association", club: "Club", collectif: "Collectif", entreprise: "Entreprise", autre: "Autre" };

const date = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" });

function Changer({ id, statut, children, variante = "secondary" }: { id: string; statut: string; children: ReactNode; variante?: "primary" | "secondary" | "danger" }) {
  return (
    <form action={changerStatutStructureAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="statut" value={statut} />
      <Button type="submit" size="sm" variant={variante}>
        {children}
      </Button>
    </form>
  );
}

const responsable = (s: StructureAdmin) => [s.dirigeant_nom, s.dirigeant_email].filter(Boolean).join(" · ") || "Aucun dirigeant";

/** Console de l'équipe Alvéo : d'abord les demandes à traiter, puis toutes les assos. */
export async function ConsoleAdmin() {
  const { stats, structures } = await tableauAdmin();
  const demandes = structures.filter((s) => s.statut === "en_attente");
  const autres = structures.filter((s) => s.statut !== "en_attente");

  const chiffres = [
    { label: "Demandes à traiter", valeur: stats.demandes_en_attente, fort: stats.demandes_en_attente > 0 },
    { label: "Assos ouvertes", valeur: stats.structures_actives },
    { label: "Comptes", valeur: stats.utilisateurs, detail: `+${stats.nouveaux_utilisateurs_30j} en 30 jours` },
    { label: "Bénévoles actifs", valeur: stats.membres_actifs },
    { label: "Événements à venir", valeur: stats.evenements_a_venir },
  ];

  return (
    <div className="flex flex-col gap-8">
      <header>
        <p className="text-[15px] text-muted">Équipe Alvéo</p>
        <h1 className="text-[32px] leading-tight font-bold text-ink">Console plateforme</h1>
      </header>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {chiffres.map((c) => (
          <div key={c.label} className={`rounded-2xl border p-4 ${c.fort ? "border-maybe-strong/40 bg-maybe-soft" : "border-line bg-card"}`}>
            <dt className="text-[13px] font-semibold text-muted">{c.label}</dt>
            <dd className="text-[28px] leading-tight font-bold text-ink">{c.valeur}</dd>
            {c.detail && <dd className="text-[13px] text-muted">{c.detail}</dd>}
          </div>
        ))}
      </dl>

      <section aria-labelledby="demandes">
        <h2 id="demandes" className="mb-3 text-xl font-bold text-ink">
          Demandes d&apos;ouverture
        </h2>
        {demandes.length === 0 ? (
          <p className="rounded-2xl border border-line bg-card px-4 py-6 text-center text-[15px] text-muted">Aucune demande en attente.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {demandes.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-card p-4">
                <div className="min-w-0 flex-1">
                  <p className="text-[17px] font-bold text-ink">{s.nom}</p>
                  <p className="text-[13px] text-muted">
                    {TYPES[s.type] ?? s.type} · {s.identifiant_officiel ? `RNA ${s.identifiant_officiel}` : "Sans RNA"} · demandée le {date(s.cree_le)}
                  </p>
                  <p className="text-[13px] text-muted">{responsable(s)}</p>
                </div>
                <div className="flex gap-2">
                  <Changer id={s.id} statut="active" variante="primary">
                    <Check className="size-4" aria-hidden />
                    Accepter
                  </Changer>
                  <Changer id={s.id} statut="refusee">
                    <X className="size-4" aria-hidden />
                    Refuser
                  </Changer>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="assos">
        <h2 id="assos" className="mb-3 text-xl font-bold text-ink">
          Toutes les associations
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-line bg-card">
          <table className="w-full min-w-[720px] text-left text-[15px]">
            <thead className="border-b border-line text-[13px] text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Association</th>
                <th className="px-4 py-3 font-semibold">Dirigeant</th>
                <th className="px-4 py-3 text-right font-semibold">Bénévoles</th>
                <th className="px-4 py-3 font-semibold">Statut</th>
                <th className="px-4 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="[&>tr+tr]:border-t [&>tr+tr]:border-line">
              {autres.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-ink">{s.nom}</p>
                    <p className="text-[13px] text-muted">Créée le {date(s.cree_le)}</p>
                  </td>
                  <td className="px-4 py-3 text-[13px] text-muted">{responsable(s)}</td>
                  <td className="px-4 py-3 text-right text-ink">{s.membres}</td>
                  <td className="px-4 py-3">
                    <Badge tone={STATUTS[s.statut].ton}>{STATUTS[s.statut].label}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {s.statut === "active" && (
                      <Changer id={s.id} statut="suspendue" variante="secondary">
                        Suspendre
                      </Changer>
                    )}
                    {s.statut === "suspendue" && <Changer id={s.id} statut="active">Rouvrir</Changer>}
                  </td>
                </tr>
              ))}
              {autres.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-muted">
                    Aucune association pour l&apos;instant.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
