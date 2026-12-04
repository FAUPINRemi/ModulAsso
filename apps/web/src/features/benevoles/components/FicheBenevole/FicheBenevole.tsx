import { notFound } from "next/navigation";
import { CalendarDays, Mail, Phone, Users } from "lucide-react";
import { EnTetePage } from "@/components/layout/EnTetePage";
import { LienVue } from "@/components/layout/Vue";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { ActionsMembre } from "@/features/benevoles/components/FicheBenevole/ActionsMembre";
import { assoCourante, ROLES } from "@/features/structure/mes-structures";
import { ApiError, apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

export type Membre = {
  id: string;
  statut: "actif" | "suspendu" | "parti";
  rejoint_le: string;
  role_id: string;
  role_code: string;
  role_libelle: string;
  nom: string | null;
  prenom: string | null;
  email: string;
  telephone: string | null;
  est_moi: boolean;
  groupes: { id: string; nom: string }[];
  evenements: { id: string; titre: string; debut: string }[];
};

const jour = (iso: string, mois: "long" | "short" = "long") =>
  new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: mois, year: mois === "long" ? "numeric" : undefined, timeZone: "Europe/Paris" });

async function lireMembre(id: string): Promise<Membre> {
  try {
    return await apiFetch<Membre>(`/membres/${id}`, { jeton: await jetonAcces(), structureId: await structureCourante() });
  } catch (erreur) {
    if (erreur instanceof ApiError && (erreur.statut === 404 || erreur.statut === 400)) notFound();
    throw erreur;
  }
}

/** Fiche bénévole : coordonnées, équipes, prochains événements. Le dirigeant gère rôle et statut. */
export async function FicheBenevole({ id }: { id: string }) {
  const [membre, { courante }, roles] = await Promise.all([
    lireMembre(id),
    assoCourante(),
    apiFetch<{ id: string; code: string; libelle: string }[]>("/roles", { jeton: await jetonAcces(), structureId: await structureCourante() }),
  ]);
  const nom = [membre.prenom, membre.nom].filter(Boolean).join(" ") || membre.email;
  const dirigeant = courante?.role_code === "dirigeant";

  return (
    <>
      <EnTetePage titre={nom} retour="/benevoles" />
      <div className="flex max-w-xl flex-col gap-4">
        <section className="flex items-center gap-3 rounded-2xl border border-line bg-card p-4">
          <Avatar name={nom} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[17px] font-bold text-ink">{nom}</p>
            <p className="text-[13px] text-muted">Membre depuis le {jour(membre.rejoint_le)}</p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <Badge tone="brand">{ROLES[membre.role_code] ?? membre.role_libelle}</Badge>
            {membre.statut !== "actif" && <Badge tone="danger">{membre.statut === "suspendu" ? "Suspendu" : "Parti"}</Badge>}
          </div>
        </section>

        <section className="flex flex-col gap-2 rounded-2xl border border-line bg-card p-4">
          <a href={`mailto:${membre.email}`} className="flex min-h-11 items-center gap-3 text-[15px] text-ink hover:text-brand-700">
            <Mail className="size-5 text-muted" aria-hidden />
            {membre.email}
          </a>
          {membre.telephone && (
            <a href={`tel:${membre.telephone}`} className="flex min-h-11 items-center gap-3 text-[15px] text-ink hover:text-brand-700">
              <Phone className="size-5 text-muted" aria-hidden />
              {membre.telephone}
            </a>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-card p-4">
          <h2 className="mb-2 flex items-center gap-2 text-[17px] font-bold text-ink">
            <Users className="size-5 text-muted" aria-hidden />
            Équipes
          </h2>
          {membre.groupes.length === 0 ? (
            <p className="text-[15px] text-muted">Dans aucune équipe pour l&apos;instant.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {membre.groupes.map((g) => (
                <Badge key={g.id}>{g.nom}</Badge>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-card p-4">
          <h2 className="mb-2 flex items-center gap-2 text-[17px] font-bold text-ink">
            <CalendarDays className="size-5 text-muted" aria-hidden />
            Prochains événements
          </h2>
          {membre.evenements.length === 0 ? (
            <p className="text-[15px] text-muted">Inscrit à aucun événement à venir.</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {membre.evenements.map((e) => (
                <li key={e.id}>
                  <LienVue href={`/agenda/${e.id}`} className="flex min-h-11 items-center justify-between gap-3 text-[15px] text-ink hover:text-brand-700">
                    <span className="truncate font-bold">{e.titre}</span>
                    <span className="flex-none text-[13px] text-muted">{jour(e.debut, "short")}</span>
                  </LienVue>
                </li>
              ))}
            </ul>
          )}
        </section>

        {dirigeant && !membre.est_moi && <ActionsMembre membre={membre} roles={roles} />}
      </div>
    </>
  );
}
