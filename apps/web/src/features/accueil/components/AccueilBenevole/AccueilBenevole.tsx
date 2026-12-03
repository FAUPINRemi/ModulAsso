import Link from "next/link";
import { CalendarPlus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { participerAction } from "@/features/planning/actions";
import { basculerTacheAction } from "@/features/planning/taches-actions";
import { addDays, startOfWeek } from "@/lib/dates";
import { EnTeteAccueil, ListeBloc, PastilleDate, Section, Vide } from "@/features/accueil/components/BlocsAccueil";
import {
  conversations, dateCourte, evenementsEntre, heureMessage, jeSuisInscrit, jourCourt, jourLong, jourParis,
  numeroJour, plageHoraire, taches,
} from "@/features/accueil/donnees";
import { SemaineBandeau } from "./SemaineBandeau";

/** Maquette Main : l'accueil d'un bénévole. Ce qui le concerne lui, dans l'ordre où il en a besoin. */
export async function AccueilBenevole({ nomAsso, modules }: { nomAsso: string; modules: Set<string> }) {
  const aujourdhui = jourParis(new Date());
  const lundi = startOfWeek(aujourdhui);
  const planning = modules.has("planning");
  const [evts, mesTaches, convs] = await Promise.all([
    planning ? evenementsEntre(lundi, addDays(aujourdhui, 21)) : [],
    planning ? taches() : [],
    modules.has("messagerie") ? conversations() : [],
  ]);

  const avenir = evts.filter((e) => jourParis(e.fin) >= aujourdhui);
  const rendezVous = avenir.filter(jeSuisInscrit).slice(0, 4);
  const proposition = avenir.find((e) => !jeSuisInscrit(e) && e.ma_participation !== "desiste");
  const aFaire = mesTaches.filter((t) => t.a_moi && !t.faite_le).slice(0, 5);
  const messages = convs.filter((c) => c.dernier_message).slice(0, 3);

  return (
    <div className="flex flex-col gap-5">
      <EnTeteAccueil nomAsso={nomAsso} />

      {proposition && (
        <div role="status" className="flex items-center gap-2.5 rounded-xl border border-maybe-strong/25 bg-maybe-soft py-2 pr-2 pl-3">
          <CalendarPlus className="size-5 flex-none text-maybe-strong" aria-hidden />
          <Link href="/agenda" className="min-w-0 flex-1">
            <span className="block text-[15px] font-bold text-ink">{jourLong(proposition.debut)} : {proposition.titre}</span>
            <span className="block text-sm text-accent">
              {plageHoraire(proposition)}
              {proposition.lieu_nom ? ` · ${proposition.lieu_nom}` : ""}
            </span>
          </Link>
          <form action={participerAction}>
            <input type="hidden" name="evenement_id" value={proposition.id} />
            <input type="hidden" name="statut" value="inscrit" />
            <Button type="submit" className="flex-none">Je viens</Button>
          </form>
        </div>
      )}

      {planning && (
        <Section titre="Cette semaine">
          <SemaineBandeau evenements={evts} aujourdhui={aujourdhui} />
        </Section>
      )}

      {planning && (
        <Section titre={`Mes rendez-vous · ${rendezVous.length}`} lien={{ href: "/agenda", texte: "Agenda" }}>
          {rendezVous.length === 0 ? (
            <Vide>Aucun rendez-vous prévu. Ouvrez l&apos;agenda pour vous inscrire.</Vide>
          ) : (
            <ListeBloc>
              {rendezVous.map((e) => (
                <Link key={e.id} href="/agenda" className="flex items-center gap-3 py-3 pr-3 pl-2 hover:bg-brand-50">
                  <PastilleDate jour={jourCourt(e.debut)} numero={numeroJour(e.debut)} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-2">
                      <span className="font-bold text-ink">{e.titre}</span>
                      <Badge tone="ok">Inscrit</Badge>
                    </span>
                    <span className="block text-sm text-muted">
                      {plageHoraire(e)}
                      {e.lieu_nom ? ` · ${e.lieu_nom}` : ""}
                    </span>
                  </span>
                </Link>
              ))}
            </ListeBloc>
          )}
        </Section>
      )}

      {planning && aFaire.length > 0 && (
        <Section titre={`À faire · ${aFaire.length}`}>
          <ListeBloc>
            {aFaire.map((t) => {
              const enRetard = t.echeance_le !== null && jourParis(t.echeance_le) < aujourdhui;
              return (
                <form key={t.id} action={basculerTacheAction} className="flex min-h-13 items-center gap-3 px-3 py-1">
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="faite" value="0" />
                  <button
                    type="submit"
                    aria-label={`Marquer « ${t.titre} » comme faite`}
                    className="size-[22px] flex-none rounded-md border-2 border-line-strong hover:border-brand-600 focus-visible:outline-2 focus-visible:outline-brand-600"
                  />
                  <span className="flex-1 text-ink">{t.titre}</span>
                  {t.echeance_le && (
                    <span className={enRetard ? "text-sm font-bold text-maybe-strong" : "text-sm text-muted"}>
                      {dateCourte(t.echeance_le)}
                    </span>
                  )}
                </form>
              );
            })}
          </ListeBloc>
        </Section>
      )}

      {modules.has("messagerie") && (
        <Section titre="Derniers messages" lien={{ href: "/messagerie", texte: "Tout voir" }}>
          {messages.length === 0 ? (
            <Vide>Aucun message pour l&apos;instant.</Vide>
          ) : (
            <ListeBloc>
              {messages.map((c) => (
                <Link key={c.id} href={`/messagerie/${c.id}`} className="flex min-h-14 items-center gap-2.5 px-3 py-1.5 hover:bg-brand-50">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold text-ink">{c.nom ?? "Conversation"}</span>
                    <span className="block truncate text-sm text-ink">{c.dernier_message}</span>
                  </span>
                  {c.dernier_message_le && (
                    <span className="text-[13px] font-bold text-brand-700">{heureMessage(c.dernier_message_le)}</span>
                  )}
                </Link>
              ))}
            </ListeBloc>
          )}
        </Section>
      )}
    </div>
  );
}
