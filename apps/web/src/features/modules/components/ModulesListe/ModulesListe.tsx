import { Badge } from "@/components/ui/Badge";
import { EnTetePage } from "@/components/layout/EnTetePage";
import { InterrupteurModule } from "@/features/modules/components/InterrupteurModule";
import { assoCourante } from "@/features/structure/mes-structures";
import { listeModules } from "@/lib/modules";

/** Maquette Modules : la liste des modules, activables par le dirigeant. Partagé bureau et mobile. */
export async function ModulesListe() {
  const [{ courante }, modules] = await Promise.all([assoCourante(), listeModules()]);
  const dirigeant = courante?.role_code === "dirigeant";

  return (
    <>
      <EnTetePage titre="Modules" info="Active seulement ce dont l'asso a besoin." />
      <p className="mb-4 max-w-xl text-[15px] text-muted">
        Un module coupé disparaît des menus pour tout le monde. Les données sont gardées et reviennent si tu le réactives.
      </p>
      <ul className="flex max-w-2xl flex-col overflow-hidden rounded-2xl border border-line bg-card">
        {modules.map((m, i) => (
          <li key={m.code} className={`flex min-h-16 items-center gap-3 px-4 py-3 ${i > 0 ? "border-t border-line" : ""}`}>
            <p className="flex-1 text-[15px] font-bold text-ink">{m.nom}</p>
            {dirigeant ? (
              <InterrupteurModule code={m.code} nom={m.nom} actif={m.actif} />
            ) : (
              <Badge tone={m.actif ? "ok" : "neutral"}>{m.actif ? "Actif" : "Coupé"}</Badge>
            )}
          </li>
        ))}
      </ul>
      {!dirigeant && <p className="mt-3 text-[13px] text-muted">Seul le dirigeant peut changer les modules.</p>}
    </>
  );
}
