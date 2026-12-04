import { EnTetePage } from "@/components/layout/EnTetePage";
import { Vide } from "@/features/accueil/components/BlocsAccueil";
import { StockListe } from "@/features/stock/components/StockListe";
import type { Produit } from "@/features/stock/components/StockListe/types";
import { apiFetch } from "@/lib/api";
import { estDirigeant } from "@/lib/role";
import { jetonAcces, structureCourante } from "@/lib/session";
import { AjouterProduit } from "./AjouterProduit";

/** Page Stock (maquettes M-Stock et B-Stock). Tout membre ajuste les quantités ; le dirigeant ajoute des produits. */
export async function ArticlesListe() {
  const [produits, dirigeant] = await Promise.all([
    apiFetch<Produit[]>("/articles", { jeton: await jetonAcces(), structureId: await structureCourante() }),
    estDirigeant(),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <EnTetePage titre="Stock" info={`${produits.length} produit${produits.length > 1 ? "s" : ""} suivi${produits.length > 1 ? "s" : ""}`} />
      {produits.length === 0 ? (
        <Vide>
          Aucun produit suivi pour l&apos;instant.{" "}
          {dirigeant ? "Ajoutez le premier : croquettes, litière, médicaments…" : "Le bureau n'a encore ajouté aucun produit."}
        </Vide>
      ) : (
        <StockListe produits={produits} />
      )}
      {dirigeant && <AjouterProduit ouvert={produits.length === 0} />}
    </div>
  );
}
