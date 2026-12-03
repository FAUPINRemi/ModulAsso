import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE, STRUCTURE_COOKIE } from "@/lib/cookies";

const REFRESH_COOKIE = "alveo_refresh";
const COOKIE_BASE = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/" };

/** Pose les jetons en cookies httpOnly : seul Next.js les lit, jamais le navigateur (règle d'archi n°4). */
export async function poserSession(accesToken: string, refreshToken: string, expiresIn: number): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, accesToken, { ...COOKIE_BASE, maxAge: expiresIn });
  jar.set(REFRESH_COOKIE, refreshToken, { ...COOKIE_BASE, maxAge: 60 * 60 * 24 * 30 });
}

export async function effacerSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(REFRESH_COOKIE);
  jar.delete(STRUCTURE_COOKIE);
}

export async function jetonAcces(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export async function jetonRafraichissement(): Promise<string | undefined> {
  return (await cookies()).get(REFRESH_COOKIE)?.value;
}

/** Structure dans laquelle le membre travaille actuellement (en-tête X-Structure des appels API). */
export async function structureCourante(): Promise<string | undefined> {
  return (await cookies()).get(STRUCTURE_COOKIE)?.value;
}

export async function choisirStructure(structureId: string): Promise<void> {
  (await cookies()).set(STRUCTURE_COOKIE, structureId, { ...COOKIE_BASE, maxAge: 60 * 60 * 24 * 365 });
}
