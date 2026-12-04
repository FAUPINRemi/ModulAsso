import { notFound } from "next/navigation";
import { CalendarDays, MapPin, Users } from "lucide-react";
import { EnTetePage } from "@/components/layout/EnTetePage";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { jourLong, plageHoraire } from "@/features/accueil/donnees";
import { DiscussionEvenement } from "@/features/planning/components/DiscussionEvenement";
import { APrevoir, type ElementAPrevoir } from "./APrevoir";
import { Effectif } from "./Effectif";
import { participerAction, supprimerEvenementAction } from "@/features/planning/actions";
import { etatModules, moduleVisible } from "@/lib/modules";
import { assoCourante } from "@/features/structure/mes-structures";
import { ApiError, apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

type Detail = {
  id: string;
  titre: string;
  description: string | null;
  debut: string;
  fin: string;
  lieu_nom: string | null;
  nb_personnes: number | null;
  ma_participation: string | null;
  mon_membre_id: string | null;
  disponibles_non_inscrits: number;
  a_prevoir: ElementAPrevoir[];
  participants: { membre_id: string; statut: string; nom: string | null; prenom: string | null }[];
};

async function lire(id: string): Promise<Detail> {
  try {
    return await apiFetch<Detail>(`/evenements/${id}`, { jeton: await jetonAcces(), structureId: await structureCourante() });
  } catch (erreur) {
    if (erreur instanceof ApiError && [400, 404, 500].includes(erreur.statut)) notFound();
    throw erreur;
  }
}

/** Fiche événement (maquette M-Evenement) : quand, où, combien il en faut, qui vient, à prévoir, conversation. */
export async function FicheEvenement({ id }: { id: string }) {
  const [e, { courante }, modules] = await Promise.all([lire(id), assoCourante(), etatModules()]);
  const encadrant = courante?.role_code === "dirigeant" || courante?.role_code === "responsable";
  const viennent = e.participants.filter((p) => p.statut === "inscrit" || p.statut === "present");
  const inscrit = e.ma_participation === "inscrit" || e.ma_participation === "present";
  const nom = (p: Detail["participants"][number]) => [p.prenom, p.nom].filter(Boolean).join(" ") || "Membre";

  return (
    <>
      <EnTetePage titre={e.titre} retour="/agenda" />
      <div className="flex max-w-xl flex-col gap-4">
        <section className="flex flex-col gap-2 rounded-2xl border border-line bg-card p-4 text-[15px] text-ink">
          <p className="flex items-center gap-3">
            <CalendarDays className="size-5 text-muted" aria-hidden />
            <span>
              <span className="font-bold">{jourLong(e.debut)}</span>, {plageHoraire(e)}
            </span>
          </p>
          {e.lieu_nom && (
            <p className="flex items-center gap-3">
              <MapPin className="size-5 text-muted" aria-hidden />
              {e.lieu_nom}
            </p>
          )}
          {e.description && <p className="mt-1 whitespace-pre-line text-muted">{e.description}</p>}
        </section>

        <form action={participerAction} className="grid grid-cols-2 gap-2">
          <input type="hidden" name="evenement_id" value={e.id} />
          {inscrit ? (
            <>
              <p className="col-span-2 rounded-xl bg-ok-soft px-4 py-3 text-[15px] font-bold text-ok-strong">Vous êtes inscrit.</p>
              <Button type="submit" name="statut" value="desiste" variant="secondary" className="col-span-2">
                Je ne peux plus venir
              </Button>
            </>
          ) : (
            <>
              <Button type="submit" name="statut" value="inscrit" size="lg">
                Je viens
              </Button>
              <Button type="submit" name="statut" value="desiste" variant="secondary" size="lg" aria-pressed={e.ma_participation === "desiste"}>
                Je ne peux pas
              </Button>
            </>
          )}
        </form>

        {(e.nb_personnes !== null || encadrant) && (
          <Effectif
            evenementId={e.id}
            inscrits={viennent.length}
            nbPersonnes={e.nb_personnes}
            disponibles={e.disponibles_non_inscrits}
            encadrant={encadrant}
          />
        )}

        <section className="rounded-2xl border border-line bg-card p-4">
          <h2 className="mb-2 flex items-center gap-2 text-[17px] font-bold text-ink">
            <Users className="size-5 text-muted" aria-hidden />
            {viennent.length === 0 ? "Personne d'inscrit" : `${viennent.length} inscrit${viennent.length > 1 ? "s" : ""}`}
          </h2>
          {viennent.length === 0 ? (
            <p className="text-[15px] text-muted">Soyez le premier à vous inscrire.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {viennent.map((p) => (
                <li key={p.membre_id} className="flex items-center gap-3">
                  <Avatar name={nom(p)} size="sm" />
                  <span className="flex-1 text-[15px] text-ink">{nom(p)}</span>
                  {p.statut === "present" && <Badge tone="ok">Présent</Badge>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <APrevoir evenementId={e.id} elements={e.a_prevoir} monMembreId={e.mon_membre_id} encadrant={encadrant} />

        {moduleVisible(modules, "messagerie") && <DiscussionEvenement evenementId={e.id} />}

        {encadrant && (
          <form action={supprimerEvenementAction}>
            <input type="hidden" name="id" value={e.id} />
            <Button type="submit" variant="ghost" className="text-danger-strong">
              Supprimer l&apos;événement
            </Button>
          </form>
        )}
      </div>
    </>
  );
}
