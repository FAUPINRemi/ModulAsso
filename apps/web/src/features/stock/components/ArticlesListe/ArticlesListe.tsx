import { Boxes } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Column, Table } from "@/components/data/Table";
import { EmptyState } from "@/components/data/EmptyState";
import { FormField } from "@/components/forms/FormField";
import { PageHeader } from "@/components/layout/PageHeader";
import { creerArticleAction, supprimerArticleAction } from "@/features/stock/actions";
import { apiFetch } from "@/lib/api";
import { estDirigeant } from "@/lib/role";
import { jetonAcces, structureCourante } from "@/lib/session";

type Article = { id: string; nom: string; unite: string; seuil_alerte: string | null; quantite: string };

function enAlerte(a: Article): boolean {
  return a.seuil_alerte !== null && Number(a.quantite) <= Number(a.seuil_alerte);
}

/** Liste des articles de stock, avec alerte de seuil. Partagée bureau/mobile. */
export async function ArticlesListe() {
  const jeton = await jetonAcces();
  const structureId = await structureCourante();
  const [articles, dirigeant] = await Promise.all([
    apiFetch<Article[]>("/articles", { jeton, structureId }),
    estDirigeant(),
  ]);

  const colonnes: Column<Article>[] = [
    { header: "Article", primary: true, cell: (a) => <Link href={`/stock/${a.id}`} className="font-semibold text-brand-700 hover:underline">{a.nom}</Link> },
    { header: "Quantité", cell: (a) => `${a.quantite} ${a.unite}` },
    {
      header: "Alerte",
      cell: (a) => (enAlerte(a) ? <Badge tone="warn">Seuil bas</Badge> : <Badge tone="ok">OK</Badge>),
    },
  ];
  if (dirigeant) {
    colonnes.push({
      header: "",
      cell: (a) => (
        <form action={supprimerArticleAction}>
          <input type="hidden" name="id" value={a.id} />
          <Button type="submit" variant="danger" size="sm">
            Supprimer
          </Button>
        </form>
      ),
    });
  }

  return (
    <>
      <PageHeader title="Stock" subtitle="Articles et quantités disponibles." />

      {dirigeant && (
        <Card className="mb-4">
          <form action={creerArticleAction} className="flex flex-wrap items-end gap-2">
            <div className="flex-1 basis-40">
              <FormField label="Nom">
                {(field) => <input {...field} name="nom" required className="w-full rounded-xl border border-line px-3 py-2.5 text-sm" />}
              </FormField>
            </div>
            <div className="basis-28">
              <FormField label="Unité">
                {(field) => <input {...field} name="unite" placeholder="kg, u..." required className="w-full rounded-xl border border-line px-3 py-2.5 text-sm" />}
              </FormField>
            </div>
            <div className="basis-28">
              <FormField label="Seuil d'alerte">
                {(field) => <input {...field} name="seuil_alerte" type="number" min="0" step="0.001" className="w-full rounded-xl border border-line px-3 py-2.5 text-sm" />}
              </FormField>
            </div>
            <Button type="submit" size="md">
              Ajouter
            </Button>
          </form>
        </Card>
      )}

      {articles.length === 0 ? (
        <EmptyState icon={Boxes} title="Aucun article" text="Ajoute un article pour suivre ton stock." />
      ) : (
        <Table caption="Articles de stock" columns={colonnes} rows={articles} getKey={(a) => a.id} />
      )}
    </>
  );
}
