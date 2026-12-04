import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { apiFetch } from "@/lib/api";
import { config } from "@/lib/config";
import { jetonAcces, structureCourante } from "@/lib/session";

const COOKIE = "alveo_agenda_google";
const RETOUR = () => `${config.publicUrl}/auth/agenda-google/rappel`;

type Attente = { state: string; verifier: string; vue: "mobile" | "bureau" };

export type EtatLiaison = { disponible: boolean; relie: boolean };

/** État de la liaison pour la page Agenda. En cas d'erreur, rien n'est proposé plutôt qu'un bouton cassé. */
export async function etatLiaison(): Promise<EtatLiaison> {
  try {
    return await apiFetch<EtatLiaison>("/moi/agenda-google", { jeton: await jetonAcces() });
  } catch {
    return { disponible: false, relie: false };
  }
}

/** Adresse Google où envoyer le navigateur. state et vérificateur PKCE restent dans un cookie httpOnly. */
export async function commencerLiaison(vue: Attente["vue"]): Promise<string> {
  const attente: Attente = { state: randomBytes(32).toString("base64url"), verifier: randomBytes(32).toString("base64url"), vue };
  const { url } = await apiFetch<{ url: string }>("/moi/agenda-google/autorisation", {
    methode: "POST",
    jeton: await jetonAcces(),
    corps: {
      redirect_uri: RETOUR(),
      state: attente.state,
      code_challenge: createHash("sha256").update(attente.verifier).digest("base64url"),
    },
  });
  (await cookies()).set(COOKIE, Buffer.from(JSON.stringify(attente)).toString("base64url"), {
    httpOnly: true,
    secure: config.isProd,
    sameSite: "lax",
    path: "/auth/agenda-google",
    maxAge: 600,
  });
  return url;
}

/** Retour de Google : vérifie state, fait garder le jeton par l'API. Renvoie la page Agenda où revenir. */
export async function terminerLiaison(code: string | null, state: string | null): Promise<string> {
  const jar = await cookies();
  const brut = jar.get(COOKIE)?.value;
  jar.delete({ name: COOKIE, path: "/auth/agenda-google" });
  const attente = lire(brut);
  const agenda = attente?.vue === "mobile" ? "/m/agenda" : "/agenda";
  if (!attente || !code || !state || state.length !== attente.state.length || !timingSafeEqual(Buffer.from(state), Buffer.from(attente.state))) {
    return `${agenda}?google=erreur`;
  }
  try {
    await apiFetch("/moi/agenda-google", {
      methode: "POST",
      jeton: await jetonAcces(),
      structureId: await structureCourante(),
      corps: { code, redirect_uri: RETOUR(), code_verifier: attente.verifier },
    });
    return `${agenda}?google=relie`;
  } catch {
    return `${agenda}?google=erreur`;
  }
}

function lire(brut: string | undefined): Attente | null {
  if (!brut) return null;
  try {
    const a = JSON.parse(Buffer.from(brut, "base64url").toString()) as Attente;
    return typeof a.state === "string" && typeof a.verifier === "string" ? a : null;
  } catch {
    return null;
  }
}
