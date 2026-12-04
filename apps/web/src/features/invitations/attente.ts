import "server-only";
import { cookies } from "next/headers";
import { INVITATION_COOKIE } from "@/lib/cookies";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JETON = /^[0-9a-f]{64}$/;

export const invitationValide = (s: unknown, t: unknown): s is string => typeof s === "string" && UUID.test(s) && typeof t === "string" && JETON.test(t);

export const cheminInvitation = (s: string, t: string) => `/invitation?s=${s}&t=${t}`;

/** Garde le lien d'invitation le temps de se connecter (1 heure). */
export async function garderInvitation(s: string, t: string): Promise<void> {
  (await cookies()).set(INVITATION_COOKIE, `${s}.${t}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60,
  });
}

/** Après une connexion : la page d'invitation en attente, sinon l'accueil. Le cookie est consommé. */
export async function suiteApresConnexion(): Promise<string> {
  const jar = await cookies();
  const valeur = jar.get(INVITATION_COOKIE)?.value;
  if (!valeur) return "/";
  jar.delete(INVITATION_COOKIE);
  const [s, t] = valeur.split(".");
  return invitationValide(s, t) ? cheminInvitation(s, t as string) : "/";
}
