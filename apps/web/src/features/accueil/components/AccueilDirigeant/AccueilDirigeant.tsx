import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { addDays } from "@/lib/dates";
import { EnTeteAccueil, ListeBloc, PastilleDate, Section, Vide } from "@/features/accueil/components/BlocsAccueil";
import {
  articles, enAlerte, evenementsEntre, jourCourt, jourLong, jourParis, numeroJour, plageHoraire, taches,
} from "@/features/accueil/donnees";

const inscritsTexte = (n: number) => (n === 0 ? "Personne d'inscrit" : `${n} inscrit${n > 1 ? "s" : ""}`);

/** Maquette M-Dirigeant : l'accueil d'un dirigeant ou d'un responsable. Ce qui demande une décision d'abord. */
export async function AccueilDirigeant({ nomAsso, modules }: { nomAsso: string; modules: Set<string> }) {
  const aujourdhui = jourParis(new Date());
  const planning = modules.has("planning");
  const stock = modules.has("stock");
  const [semaine, toutesTaches, tousArticles] = await Promise.all([
    planning ? evenementsEntre(aujourdhui, addDays(aujourdhui, 8)) : [],
    planning ? taches() : [],
    stock ? articles() : [],
  ]);

  const enRetard = toutesTaches.filter((t) => !t.faite_le && t.echeance_le && jourParis(t.echeance_le) < aujourdhui);
  const aRacheter = tousArticles.filter(enAlerte);
  const prochain = semaine.find((e) => jourParis(e.fin) >= aujourdhui);

  // « À faire en premier » : une tâche en retard passe avant le prochain événement.
  const urgent = enRetard[0]
    ? { titre: `Tâche en retard : ${enRetard[0].titre}`, detail: enRetard.length > 1 ? `et ${enRetard.length - 1} autre${enRetard.length > 2 ? "s" : ""}` : "À faire ou à confier", href: "/taches", action: "Voir les tâches" }
    : prochain
      ? { titre: `${jourLong(prochain.debut)} : ${prochain.titre}`, detail: `${plageHoraire(prochain)} · ${inscritsTexte(Number(prochain.inscrits))}`, href: "/agenda", action: "Voir l'agenda" }
      : null;

  return (
    <div className="flex flex-col gap-[18px]">
      <EnTeteAccueil nomAsso={nomAsso} encadrant />

      {urgent && (
        <div className="flex flex-col gap-2.5 rounded-[18px] bg-brand-900 p-4 text-white">
          <p className="text-sm font-bold text-brand-200">À faire en premier</p>
          <Link href={urgent.href}>
            <span className="block text-[19px] font-bold">{urgent.titre}</span>
            <span className="block text-[15px] text-brand-200">{urgent.detail}</span>
          </Link>
          <Link
            href={urgent.href}
            className="flex min-h-12 items-center justify-center rounded-xl bg-card font-bold text-brand-900 hover:bg-brand-50"
          >
            {urgent.action}
          </Link>
        </div>
      )}

      {planning && (
        <Section titre="Cette semaine" lien={{ href: "/agenda", texte: "Agenda" }}>
          {semaine.length === 0 ? (
            <Vide>Rien de prévu cette semaine. Ajoutez un événement depuis l&apos;agenda.</Vide>
          ) : (
            <ListeBloc>
              {semaine.slice(0, 5).map((e) => {
                const n = Number(e.inscrits);
                return (
                  <Link key={e.id} href="/agenda" className="flex min-h-15 items-center gap-3 px-3.5 py-1.5 hover:bg-brand-50">
                    <PastilleDate jour={jourCourt(e.debut)} numero={numeroJour(e.debut)} />
                    <span className="flex-1 font-bold text-ink">{e.titre}</span>
                    <Badge tone={n === 0 ? "maybe" : "ok"}>{inscritsTexte(n)}</Badge>
                  </Link>
                );
              })}
            </ListeBloc>
          )}
        </Section>
      )}

      {(planning || stock) && (
        <Section titre="À surveiller">
          {enRetard.length === 0 && aRacheter.length === 0 ? (
            <Vide>Rien à surveiller pour l&apos;instant.</Vide>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {enRetard[0] && (
                <Carte href="/taches" ton="text-danger-strong" titre="Tâches en retard" nom={enRetard[0].titre} reste={enRetard.length - 1} />
              )}
              {aRacheter[0] && (
                <Carte href="/stock" ton="text-maybe-strong" titre="À racheter" nom={aRacheter[0].nom} reste={aRacheter.length - 1} />
              )}
            </div>
          )}
        </Section>
      )}
    </div>
  );
}

function Carte({ href, ton, titre, nom, reste }: { href: string; ton: string; titre: string; nom: string; reste: number }) {
  return (
    <Link href={href} className="flex items-center gap-2 rounded-2xl border border-line bg-card p-3.5 hover:bg-brand-50 only:col-span-2">
      <span className="flex flex-1 flex-col gap-1">
        <span className={`text-sm font-bold ${ton}`}>{titre}</span>
        <span className="font-bold text-ink">{nom}</span>
        {reste > 0 && <span className="text-sm text-muted">et {reste} autre{reste > 1 ? "s" : ""}</span>}
      </span>
      <ChevronRight className="size-5 text-muted" aria-hidden />
    </Link>
  );
}
