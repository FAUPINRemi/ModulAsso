import { Badge } from "@/components/ui/Badge";
import { apiFetch } from "@/lib/api";
import { formatDelay } from "@/lib/dates";
import { jetonAcces, structureCourante } from "@/lib/session";

type Tache = { id: string; titre: string; echeance_le: string | null; faite_le: string | null };

/** Prochaines tâches à faire, triées par échéance. */
export async function TachesWidget() {
  const taches = await apiFetch<Tache[]>("/taches", { jeton: await jetonAcces(), structureId: await structureCourante() });
  const aFaire = taches.filter((t) => !t.faite_le).slice(0, 5);
  const maintenant = new Date().getTime();

  if (aFaire.length === 0) return <p className="text-sm text-muted">Aucune tâche en attente.</p>;

  return (
    <ul className="flex flex-col gap-2">
      {aFaire.map((t) => {
        const jours = t.echeance_le ? Math.ceil((new Date(t.echeance_le).getTime() - maintenant) / 86_400_000) : null;
        return (
          <li key={t.id} className="flex items-center justify-between gap-3">
            <span className="text-sm">{t.titre}</span>
            {jours !== null && <Badge tone={jours < 0 ? "danger" : "neutral"}>{formatDelay(jours)}</Badge>}
          </li>
        );
      })}
    </ul>
  );
}
