import { Check, FileText, Package, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ajouterAPrevoirAction, modifierAPrevoirAction, supprimerAPrevoirAction } from "@/features/planning/a-prevoir-actions";
import { cx } from "@/lib/cx";

export type ElementAPrevoir = {
  id: string;
  type: "materiel" | "document";
  libelle: string;
  quantite: number | null;
  fait: boolean;
  membre_id: string | null;
  membre_prenom: string | null;
  membre_nom: string | null;
};

type Props = { evenementId: string; elements: ElementAPrevoir[]; monMembreId: string | null; encadrant: boolean };

/** Maquette M-Evenement, « À prévoir » : chacun peut dire qu'il s'en occupe et cocher quand c'est fait. */
export function APrevoir({ evenementId, elements, monMembreId, encadrant }: Props) {
  if (elements.length === 0 && !encadrant) return null;
  const champs = (id: string, champ: string, valeur: boolean) => (
    <>
      <input type="hidden" name="evenement_id" value={evenementId} />
      <input type="hidden" name="element_id" value={id} />
      <input type="hidden" name="champ" value={champ} />
      <input type="hidden" name="valeur" value={valeur ? "oui" : "non"} />
    </>
  );

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-[15px] font-bold text-muted">À prévoir</h2>
      {elements.length > 0 && (
        <ul className="rounded-2xl border border-line bg-card [&>li+li]:border-t [&>li+li]:border-line">
          {elements.map((e) => {
            const Icone = e.type === "document" ? FileText : Package;
            const qui = e.membre_id === monMembreId ? "Vous" : [e.membre_prenom, e.membre_nom].filter(Boolean).join(" ");
            return (
              <li key={e.id} className="flex min-h-14 items-center gap-3 px-3 py-2">
                <form action={modifierAPrevoirAction}>
                  {champs(e.id, "fait", !e.fait)}
                  <button
                    type="submit"
                    aria-label={e.fait ? `Décocher « ${e.libelle} »` : `Cocher « ${e.libelle} » : c'est prêt`}
                    aria-pressed={e.fait}
                    className={cx(
                      "flex size-11 items-center justify-center rounded-xl border",
                      e.fait ? "border-brand-600 bg-brand-600 text-white" : "border-line-strong bg-card text-transparent hover:bg-brand-50",
                    )}
                  >
                    <Check className="size-5" aria-hidden />
                  </button>
                </form>
                <Icone className="size-5 flex-none text-muted" aria-hidden />
                <span className={cx("min-w-0 flex-1 text-base text-ink", e.fait && "text-muted line-through")}>
                  {e.quantite ? `${e.quantite} × ` : ""}
                  {e.libelle}
                  <span className="sr-only">{e.type === "document" ? " (document)" : " (matériel)"}</span>
                </span>
                {e.membre_id ? (
                  <form action={modifierAPrevoirAction}>
                    {champs(e.id, "je_m_en_occupe", false)}
                    {e.membre_id === monMembreId ? (
                      <button type="submit" className="min-h-11 px-1 text-sm font-bold text-brand-700 hover:underline">Vous · Annuler</button>
                    ) : (
                      <span className="text-sm text-muted">{qui || "Un membre"}</span>
                    )}
                  </form>
                ) : (
                  <form action={modifierAPrevoirAction}>
                    {champs(e.id, "je_m_en_occupe", true)}
                    <button type="submit" className="min-h-11 rounded-lg px-2 text-sm font-bold text-brand-700 hover:bg-brand-50">Je m&apos;en occupe</button>
                  </form>
                )}
                {encadrant && (
                  <form action={supprimerAPrevoirAction}>
                    <input type="hidden" name="evenement_id" value={evenementId} />
                    <input type="hidden" name="element_id" value={e.id} />
                    <button type="submit" aria-label={`Retirer « ${e.libelle} »`} className="flex size-11 items-center justify-center rounded-xl text-muted hover:bg-danger-soft hover:text-danger-strong">
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {encadrant && (
        <form action={ajouterAPrevoirAction} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-2xl border border-line bg-card p-3">
          <input type="hidden" name="evenement_id" value={evenementId} />
          <Input name="libelle" required maxLength={150} aria-label="Matériel ou document à prendre" placeholder="Gilets jaunes, attestation…" className="col-span-2" />
          <div className="grid grid-cols-2 gap-2">
            <select name="type" aria-label="Type" defaultValue="materiel" className="min-h-11 rounded-xl border border-line-strong bg-card px-3 text-base text-ink">
              <option value="materiel">Matériel</option>
              <option value="document">Document</option>
            </select>
            <Input name="quantite" type="number" min={1} max={999} inputMode="numeric" aria-label="Quantité (facultatif)" placeholder="Quantité" />
          </div>
          <Button type="submit" variant="secondary">Ajouter</Button>
        </form>
      )}
    </section>
  );
}
