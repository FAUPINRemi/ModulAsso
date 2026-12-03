import { PackageOpen } from "lucide-react";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { EmptyState } from "@/components/data/EmptyState";
import { FormField } from "@/components/forms/FormField";
import { PageHeader } from "@/components/layout/PageHeader";
import { ajouterLotAction, creerMouvementAction } from "@/features/stock/actions";
import { apiFetch } from "@/lib/api";
import { estDirigeant } from "@/lib/role";
import { jetonAcces, structureCourante } from "@/lib/session";

type Article = { id: string; nom: string; unite: string; quantite: string };
type Lot = { id: string; quantite: string; date_peremption: string | null };
type Mouvement = { id: string; quantite: string; motif: string; cree_le: string };

const MOTIFS = [
  { valeur: "entree", libelle: "Entrée" },
  { valeur: "sortie", libelle: "Sortie" },
  { valeur: "perte", libelle: "Perte" },
  { valeur: "inventaire", libelle: "Inventaire" },
];

/** Détail d'un article : ses lots et l'historique des mouvements. Partagée bureau/mobile. */
export async function ArticleDetail({ id }: { id: string }) {
  const jeton = await jetonAcces();
  const structureId = await structureCourante();
  const [articles, lots, dirigeant] = await Promise.all([
    apiFetch<Article[]>("/articles", { jeton, structureId }),
    apiFetch<Lot[]>(`/articles/${id}/lots`, { jeton, structureId }),
    estDirigeant(),
  ]);
  const article = articles.find((a) => a.id === id);
  if (!article) {
    notFound();
  }

  return (
    <>
      <PageHeader title={article.nom} subtitle={`${article.quantite} ${article.unite} en stock.`} />

      {dirigeant && (
        <Card className="mb-4">
          <CardTitle className="mb-3">Ajouter un lot</CardTitle>
          <form action={ajouterLotAction} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="article_id" value={article.id} />
            <div className="basis-28">
              <FormField label="Quantité">
                {(field) => <input {...field} name="quantite" type="number" min="0" step="0.001" required className="w-full rounded-xl border border-line px-3 py-2.5 text-sm" />}
              </FormField>
            </div>
            <div className="basis-40">
              <FormField label="Péremption" hint="Facultatif">
                {(field) => <input {...field} name="date_peremption" type="date" className="w-full rounded-xl border border-line px-3 py-2.5 text-sm" />}
              </FormField>
            </div>
            <Button type="submit" size="md">
              Ajouter
            </Button>
          </form>
        </Card>
      )}

      {lots.length === 0 ? (
        <EmptyState icon={PackageOpen} title="Aucun lot" text="Pas encore de stock pour cet article." />
      ) : (
        <ul className="flex flex-col gap-3">
          {lots.map((lot) => (
            <li key={lot.id}>
              <LotCard lot={lot} articleId={article.id} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

async function LotCard({ lot, articleId }: { lot: Lot; articleId: string }) {
  const jeton = await jetonAcces();
  const structureId = await structureCourante();
  const mouvements = await apiFetch<Mouvement[]>(`/lots/${lot.id}/mouvements`, { jeton, structureId });

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold">{lot.quantite}</p>
          {lot.date_peremption && <p className="text-sm text-muted">Péremption : {lot.date_peremption}</p>}
        </div>
        <form action={creerMouvementAction} className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="article_id" value={articleId} />
          <input type="hidden" name="lot_id" value={lot.id} />
          <select name="motif" required className="rounded-xl border border-line px-3 py-2.5 text-sm">
            {MOTIFS.map((m) => (
              <option key={m.valeur} value={m.valeur}>
                {m.libelle}
              </option>
            ))}
          </select>
          <input
            name="quantite"
            type="number"
            min="0"
            step="0.001"
            required
            placeholder="Quantité"
            className="w-28 rounded-xl border border-line px-3 py-2.5 text-sm"
          />
          <Button type="submit" size="sm">
            Enregistrer
          </Button>
        </form>
      </div>

      {mouvements.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1 border-t border-line pt-3 text-sm text-muted">
          {mouvements.map((m) => (
            <li key={m.id} className="flex justify-between gap-3">
              <span>{MOTIFS.find((x) => x.valeur === m.motif)?.libelle ?? m.motif}</span>
              <span>{m.quantite}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
