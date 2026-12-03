import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { ApiError, apiFetch } from "@/lib/api";
import { config } from "@/lib/config";
import { poserSession } from "@/lib/session";

export type Fournisseur = "google" | "apple";

const COOKIE = "alveo_oauth";
const DUREE_COOKIE = 10 * 60;

type Attente = { fournisseur: Fournisseur; state: string; nonce: string; verifier?: string };
type JetonsReponse = { access_token: string; refresh_token: string; expires_in: number };

export function estFournisseur(valeur: string): valeur is Fournisseur {
  return valeur === "google" || valeur === "apple";
}

/** Fournisseurs configurés côté API. En cas d'erreur, aucun bouton plutôt qu'un bouton cassé. */
export async function fournisseursActifs(): Promise<Fournisseur[]> {
  try {
    const reponse = await apiFetch<{ fournisseurs: string[] }>("/auth/externe");
    return reponse.fournisseurs.filter(estFournisseur);
  } catch {
    return [];
  }
}

const aleatoire = () => randomBytes(32).toString("base64url");
const adresseRetour = (f: Fournisseur) => `${config.publicUrl}/auth/${f}/rappel`;

/**
 * Prépare la redirection vers Google ou Apple. state (anti-CSRF), nonce (anti-rejeu) et le
 * vérificateur PKCE restent dans un cookie httpOnly de 10 minutes, jamais lisible par le navigateur.
 */
export async function commencer(fournisseur: Fournisseur): Promise<string> {
  const attente: Attente = { fournisseur, state: aleatoire(), nonce: aleatoire() };
  // Apple ne gère pas PKCE : Google seulement.
  if (fournisseur === "google") attente.verifier = aleatoire();

  const { url } = await apiFetch<{ url: string }>(`/auth/externe/${fournisseur}/autorisation`, {
    methode: "POST",
    corps: {
      redirect_uri: adresseRetour(fournisseur),
      state: attente.state,
      nonce: attente.nonce,
      code_challenge: attente.verifier ? createHash("sha256").update(attente.verifier).digest("base64url") : undefined,
    },
  });

  // Apple revient en POST depuis son domaine : le cookie doit être SameSite=None (donc Secure).
  (await cookies()).set(COOKIE, Buffer.from(JSON.stringify(attente)).toString("base64url"), {
    httpOnly: true,
    secure: config.isProd,
    sameSite: config.isProd ? "none" : "lax",
    path: "/auth",
    maxAge: DUREE_COOKIE,
  });

  return url;
}

export type ErreurExterne = "externe" | "compte" | "indisponible";

/** Termine la connexion : vérifie state, fait échanger le code par l'API, pose la session. */
export async function terminer(
  fournisseur: Fournisseur,
  retour: { code: string | null; state: string | null; prenom?: string; nom?: string },
): Promise<ErreurExterne | null> {
  const jar = await cookies();
  const brut = jar.get(COOKIE)?.value;
  jar.delete({ name: COOKIE, path: "/auth" });

  const attente = lireAttente(brut);
  if (!attente || attente.fournisseur !== fournisseur || !retour.code || !memeTexte(retour.state, attente.state)) {
    return "externe";
  }

  try {
    const jetons = await apiFetch<JetonsReponse>(`/auth/externe/${fournisseur}`, {
      methode: "POST",
      corps: {
        code: retour.code,
        redirect_uri: adresseRetour(fournisseur),
        nonce: attente.nonce,
        code_verifier: attente.verifier,
        prenom: retour.prenom,
        nom: retour.nom,
      },
    });
    await poserSession(jetons.access_token, jetons.refresh_token, jetons.expires_in);
    return null;
  } catch (erreur) {
    if (erreur instanceof ApiError && erreur.statut === 409) return "compte";
    if (erreur instanceof ApiError && erreur.statut === 503) return "indisponible";
    return "externe";
  }
}

function lireAttente(brut: string | undefined): Attente | null {
  if (!brut) return null;
  try {
    const attente = JSON.parse(Buffer.from(brut, "base64url").toString()) as Attente;
    return estFournisseur(attente.fournisseur) && attente.state && attente.nonce ? attente : null;
  } catch {
    return null;
  }
}

function memeTexte(a: string | null, b: string): boolean {
  if (!a || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}
