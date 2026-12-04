"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

function revalider(articleId?: string): void {
  revalidatePath("/stock");
  revalidatePath("/m/stock");
  if (articleId) {
    revalidatePath(`/stock/${articleId}`);
    revalidatePath(`/m/stock/${articleId}`);
  }
}

export async function creerArticleAction(donnees: FormData): Promise<void> {
  const nom = String(donnees.get("nom") ?? "").trim();
  const unite = String(donnees.get("unite") ?? "").trim();
  if (!nom || !unite) {
    return;
  }

  await apiFetch("/articles", {
    methode: "POST",
    corps: { nom, unite, seuil_alerte: Number(donnees.get("seuil_alerte")) || null },
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  });

  revalider();
}

export async function supprimerArticleAction(donnees: FormData): Promise<void> {
  const id = String(donnees.get("id") ?? "");
  if (!id) {
    return;
  }

  await apiFetch(`/articles/${id}`, {
    methode: "DELETE",
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  });

  revalider();
}

export async function ajouterLotAction(donnees: FormData): Promise<void> {
  const articleId = String(donnees.get("article_id") ?? "");
  const quantite = Number(donnees.get("quantite"));
  if (!articleId || !Number.isFinite(quantite) || quantite < 0) {
    return;
  }

  await apiFetch(`/articles/${articleId}/lots`, {
    methode: "POST",
    corps: { quantite, date_peremption: String(donnees.get("date_peremption") ?? "") || null },
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  });

  revalider(articleId);
}

export async function creerMouvementAction(donnees: FormData): Promise<void> {
  const articleId = String(donnees.get("article_id") ?? "");
  const lotId = String(donnees.get("lot_id") ?? "");
  const motif = String(donnees.get("motif") ?? "");
  const saisie = Number(donnees.get("quantite"));
  if (!lotId || !motif || !Number.isFinite(saisie) || saisie === 0) {
    return;
  }
  const quantite = motif === "entree" || motif === "inventaire" ? Math.abs(saisie) : -Math.abs(saisie);

  await apiFetch(`/lots/${lotId}/mouvements`, {
    methode: "POST",
    corps: { quantite, motif },
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  });

  revalider(articleId);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type EtatAjustement = { erreur?: string };

/** Boutons + et − de la page Stock. Ouvert à tout membre. */
export async function ajusterStockAction(_etat: EtatAjustement, donnees: FormData): Promise<EtatAjustement> {
  const articleId = String(donnees.get("article_id") ?? "");
  const sens = String(donnees.get("sens") ?? "");
  if (!UUID.test(articleId) || !["plus", "moins"].includes(sens)) return { erreur: "Produit inconnu." };
  try {
    await apiFetch(`/articles/${articleId}/ajuster`, {
      methode: "POST",
      corps: { sens },
      jeton: await jetonAcces(),
      structureId: await structureCourante(),
    });
  } catch {
    return { erreur: sens === "moins" ? "Il n'en reste plus." : "La quantité n'a pas changé. Réessayez." };
  }
  revalider(articleId);
  revalidatePath("/tableau-de-bord");
  revalidatePath("/m");
  return {};
}
