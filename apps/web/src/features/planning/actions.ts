"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import { parisVersIso } from "@/lib/heure-paris";
import { jetonAcces, structureCourante } from "@/lib/session";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function revaliderAgenda(id?: string): void {
  for (const p of ["/agenda", "/m/agenda", "/tableau-de-bord", "/m"]) revalidatePath(p);
  if (id) {
    revalidatePath(`/agenda/${id}`);
    revalidatePath(`/m/agenda/${id}`);
  }
}

export async function participerAction(donnees: FormData): Promise<void> {
  const evenementId = String(donnees.get("evenement_id") ?? "");
  const statut = String(donnees.get("statut") ?? "");
  if (!evenementId || !statut) {
    return;
  }

  await apiFetch(`/evenements/${evenementId}/participation`, {
    methode: "PUT",
    corps: { statut },
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  });

  revaliderAgenda(evenementId);
}

export type EtatEvenement = { erreur?: string };

type ElementAPrevoir = { type: "materiel" | "document"; libelle: string; quantite: number | null };

/** Lignes « À prévoir » du formulaire (champs répétés). Les lignes sans libellé sont ignorées. Texte = erreur. */
function lireAPrevoir(donnees: FormData): ElementAPrevoir[] | string {
  const types = donnees.getAll("a_prevoir_type").map(String);
  const libelles = donnees.getAll("a_prevoir_libelle").map((v) => String(v).trim());
  const quantites = donnees.getAll("a_prevoir_quantite").map((v) => String(v).trim());
  const elements: ElementAPrevoir[] = [];
  for (const [i, libelle] of libelles.entries()) {
    if (libelle === "") continue;
    const type = types[i] === "document" ? "document" : "materiel";
    const quantite = quantites[i] ? Number(quantites[i]) : null;
    if (libelle.length > 150) return "Un élément à prévoir dépasse 150 caractères.";
    if (quantite !== null && (!Number.isInteger(quantite) || quantite < 1 || quantite > 999)) {
      return `Quantité de « ${libelle} » : un nombre entre 1 et 999.`;
    }
    elements.push({ type, libelle, quantite });
  }
  return elements.length > 30 ? "30 éléments à prévoir au plus." : elements;
}

/** Créer un événement. Dirigeant et responsable (vérifié par l'API). */
export async function creerEvenementAction(_etat: EtatEvenement, donnees: FormData): Promise<EtatEvenement> {
  const champ = (nom: string) => String(donnees.get(nom) ?? "").trim();
  const titre = champ("titre");
  const lieu = champ("lieu_id");
  if (titre.length < 2 || titre.length > 150) return { erreur: "Donnez un titre (2 à 150 caractères)." };

  const debut = parisVersIso(champ("date"), champ("debut"));
  const fin = parisVersIso(champ("date"), champ("fin"));
  if (!debut || !fin) return { erreur: "Choisissez une date et des heures." };
  if (fin <= debut) return { erreur: "L'heure de fin doit être après l'heure de début." };

  const nbTexte = champ("nb_personnes");
  const nbPersonnes = nbTexte === "" ? null : Number(nbTexte);
  if (nbPersonnes !== null && (!Number.isInteger(nbPersonnes) || nbPersonnes < 1 || nbPersonnes > 999)) {
    return { erreur: "Le nombre de personnes attendues doit être entre 1 et 999, ou laissé vide." };
  }
  const aPrevoir = lireAPrevoir(donnees);
  if (typeof aPrevoir === "string") return { erreur: aPrevoir };

  let id: string;
  try {
    ({ id } = await apiFetch<{ id: string }>("/evenements", {
      methode: "POST",
      corps: { titre, description: champ("description") || null, debut, fin, lieu_id: UUID.test(lieu) ? lieu : null, nb_personnes: nbPersonnes, a_prevoir: aPrevoir },
      jeton: await jetonAcces(),
      structureId: await structureCourante(),
    }));
  } catch (erreur) {
    if (erreur instanceof ApiError && erreur.statut === 403) return { erreur: "Seuls le dirigeant et les responsables peuvent créer un événement." };
    if (erreur instanceof ApiError && erreur.statut === 400) return { erreur: erreur.message };
    return { erreur: "Création impossible. Réessayez." };
  }

  revaliderAgenda();
  redirect(`/agenda/${id}`);
}

export async function supprimerEvenementAction(donnees: FormData): Promise<void> {
  const id = String(donnees.get("id") ?? "");
  if (!UUID.test(id)) return;
  await apiFetch(`/evenements/${id}`, { methode: "DELETE", jeton: await jetonAcces(), structureId: await structureCourante() });
  revaliderAgenda();
  redirect("/agenda");
}
