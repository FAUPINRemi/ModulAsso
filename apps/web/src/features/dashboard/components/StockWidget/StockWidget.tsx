import { Badge } from "@/components/ui/Badge";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

type Article = { id: string; nom: string; unite: string; seuil_alerte: string | null; quantite: string };

/** Articles sous leur seuil d'alerte. */
export async function StockWidget() {
  const articles = await apiFetch<Article[]>("/articles", { jeton: await jetonAcces(), structureId: await structureCourante() });
  const enAlerte = articles.filter((a) => a.seuil_alerte !== null && Number(a.quantite) <= Number(a.seuil_alerte));

  if (enAlerte.length === 0) return <p className="text-sm text-muted">Aucune alerte de stock.</p>;

  return (
    <ul className="flex flex-col gap-2">
      {enAlerte.map((a) => (
        <li key={a.id} className="flex items-center justify-between gap-3">
          <span className="text-sm">{a.nom}</span>
          <Badge tone="danger">
            {a.quantite} {a.unite}
          </Badge>
        </li>
      ))}
    </ul>
  );
}
