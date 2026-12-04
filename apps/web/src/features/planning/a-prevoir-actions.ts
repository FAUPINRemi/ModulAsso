"use server";

import { revalidatePath } from "next/cache";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TYPES = ["materiel", "document"];

const options = async () => ({ jeton: await jetonAcces(), structureId: await structureCourante() });

function revaliderFiche(id: string): void {
  for (const p of [`/agenda/${id}`, `/m/agenda/${id}`, "/agenda", "/m/agenda"]) revalidatePath(p);
}

/** Entier entre 1 et 999, null si vide. undefined si la saisie est invalide. */
function lireNombre(valeur: FormDataEntryValue | null): number | null | undefined {
  const texte = String(valeur ?? "").trim();
  if (texte === "") return null;
  const n = Number(texte);
  return Number.isInteger(n) && n >= 1 && n <= 999 ? n : undefined;
}

/** Nombre de personnes attendues, depuis la fiche. Vide = pas de nombre. Encadrant (vérifié par l'API). */
export async function modifierNbPersonnesAction(donnees: FormData): Promise<void> {
  const id = String(donnees.get("evenement_id") ?? "");
  const nombre = lireNombre(donnees.get("nb_personnes"));
  if (!UUID.test(id) || nombre === undefined) return;
  await apiFetch(`/evenements/${id}`, { methode: "PATCH", corps: { nb_personnes: nombre }, ...(await options()) });
  revaliderFiche(id);
}

/** Ajouter du matériel ou un document à prendre. Encadrant (vérifié par l'API). */
export async function ajouterAPrevoirAction(donnees: FormData): Promise<void> {
  const id = String(donnees.get("evenement_id") ?? "");
  const type = String(donnees.get("type") ?? "");
  const libelle = String(donnees.get("libelle") ?? "").trim();
  const quantite = lireNombre(donnees.get("quantite"));
  if (!UUID.test(id) || !TYPES.includes(type) || libelle === "" || libelle.length > 150 || quantite === undefined) return;
  await apiFetch(`/evenements/${id}/a-prevoir`, { methode: "POST", corps: { type, libelle, quantite }, ...(await options()) });
  revaliderFiche(id);
}

/** Cocher « c'est fait » ou « je m'en occupe ». Ouvert à tous les membres. */
export async function modifierAPrevoirAction(donnees: FormData): Promise<void> {
  const id = String(donnees.get("evenement_id") ?? "");
  const elementId = String(donnees.get("element_id") ?? "");
  const champ = String(donnees.get("champ") ?? "");
  const valeur = donnees.get("valeur") === "oui";
  if (!UUID.test(id) || !UUID.test(elementId) || !["fait", "je_m_en_occupe"].includes(champ)) return;
  await apiFetch(`/evenements/${id}/a-prevoir/${elementId}`, { methode: "PATCH", corps: { [champ]: valeur }, ...(await options()) });
  revaliderFiche(id);
}

export async function supprimerAPrevoirAction(donnees: FormData): Promise<void> {
  const id = String(donnees.get("evenement_id") ?? "");
  const elementId = String(donnees.get("element_id") ?? "");
  if (!UUID.test(id) || !UUID.test(elementId)) return;
  await apiFetch(`/evenements/${id}/a-prevoir/${elementId}`, { methode: "DELETE", ...(await options()) });
  revaliderFiche(id);
}
