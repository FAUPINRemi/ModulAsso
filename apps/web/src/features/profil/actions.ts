"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { VUE_COOKIE } from "@/lib/cookies";

/** Choix manuel de l'affichage : le cookie passe avant la détection du téléphone (proxy.ts). */
export async function choisirVueAction(donnees: FormData): Promise<void> {
  const vue = donnees.get("vue") === "mobile" ? "mobile" : "bureau";
  (await cookies()).set(VUE_COOKIE, vue, { sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  redirect(vue === "mobile" ? "/m/profil" : "/profil");
}
