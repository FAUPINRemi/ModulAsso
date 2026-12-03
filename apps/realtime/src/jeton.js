import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Vérifie un jeton d'accès émis par l'API (App\Auth\Jwt : HS256, type "acces").
 * Renvoie l'id de l'utilisateur, ou null si le jeton est faux, d'un autre type ou expiré.
 */
export function utilisateurDuJeton(jeton, secret, maintenant = Date.now()) {
  if (typeof jeton !== "string") return null;
  const morceaux = jeton.split(".");
  if (morceaux.length !== 3) return null;
  const [entete, charge, signature] = morceaux;

  const attendue = createHmac("sha256", secret).update(`${entete}.${charge}`).digest();
  const recue = Buffer.from(signature, "base64url");
  if (recue.length !== attendue.length || !timingSafeEqual(recue, attendue)) return null;

  try {
    if (JSON.parse(Buffer.from(entete, "base64url").toString()).alg !== "HS256") return null;
    const donnees = JSON.parse(Buffer.from(charge, "base64url").toString());
    if (donnees.type !== "acces" || typeof donnees.exp !== "number" || donnees.exp * 1000 <= maintenant) return null;
    return typeof donnees.sub === "string" ? donnees.sub : null;
  } catch {
    return null;
  }
}

/**
 * Refuse les pages d'autres sites (détournement de WebSocket avec le cookie de session).
 * Le navigateur n'envoie pas Origin sur un GET de même origine (transport polling) : on s'appuie alors
 * sur Sec-Fetch-Site. Une requête d'un autre site porte toujours l'un ou l'autre.
 */
export function origineAcceptee(entetes, origine) {
  if (!origine) return true;
  const recue = entetes.origin;
  if (recue) return recue === origine;
  const site = entetes["sec-fetch-site"];
  return !site || site === "same-origin";
}

/** Lit un cookie dans l'en-tête Cookie de la poignée de main. */
export function lireCookie(entete, nom) {
  for (const morceau of (entete ?? "").split(";")) {
    const i = morceau.indexOf("=");
    if (i > 0 && morceau.slice(0, i).trim() === nom) return decodeURIComponent(morceau.slice(i + 1).trim());
  }
  return null;
}
