import { Plus } from "lucide-react";
import { FormField } from "@/components/forms/FormField";
import { Button } from "@/components/ui/Button";
import { buttonClasses } from "@/components/ui/Button/Button";
import { Input } from "@/components/ui/Input";
import { creerArticleAction } from "@/features/stock/actions";

/** « Ajouter un produit » (dirigeant) : nom, unité, minimum. Replié tant qu'on ne l'ouvre pas. */
export function AjouterProduit({ ouvert = false }: { ouvert?: boolean }) {
  return (
    <details open={ouvert} className="group">
      <summary className={buttonClasses("primary", "lg", false, "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
        <Plus className="size-5" aria-hidden />
        Ajouter un produit
      </summary>
      <form action={creerArticleAction} className="mt-3 grid gap-3 rounded-2xl border border-line bg-card p-4 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end">
        <FormField label="Produit">{(f) => <Input {...f} name="nom" required maxLength={150} placeholder="Croquettes chatons" />}</FormField>
        <FormField label="Unité">{(f) => <Input {...f} name="unite" required maxLength={20} placeholder="sacs, boîtes…" />}</FormField>
        <FormField label="Minimum (facultatif)">{(f) => <Input {...f} name="seuil_alerte" type="number" min={0} step="any" inputMode="decimal" />}</FormField>
        <Button type="submit" size="lg">Ajouter</Button>
      </form>
    </details>
  );
}
