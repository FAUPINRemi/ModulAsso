import { NextResponse, type NextRequest } from "next/server";
import { estFournisseur, terminer, type Fournisseur } from "@/features/auth/externe";
import { suiteApresConnexion } from "@/features/invitations/attente";
import { config } from "@/lib/config";

type Contexte = { params: Promise<{ fournisseur: string }> };

// Google revient en GET (?code=&state=). Apple revient en POST (form_post).
export async function GET(requete: NextRequest, { params }: Contexte) {
  const { fournisseur } = await params;
  const q = requete.nextUrl.searchParams;
  return finir(fournisseur, { code: q.get("code"), state: q.get("state") });
}

export async function POST(requete: NextRequest, { params }: Contexte) {
  const { fournisseur } = await params;
  const formulaire = await requete.formData();
  // Apple n'envoie le nom qu'à la toute première connexion, dans "user" (JSON).
  const nom = lireNomApple(formulaire.get("user"));
  return finir(fournisseur, {
    code: texte(formulaire.get("code")),
    state: texte(formulaire.get("state")),
    ...nom,
  });
}

async function finir(fournisseur: string, retour: Parameters<typeof terminer>[1]) {
  if (!estFournisseur(fournisseur)) return redirection("/connexion");
  const erreur = await terminer(fournisseur as Fournisseur, retour);
  // 303 : après un POST, le navigateur suit en GET.
  return redirection(erreur ? `/connexion?erreur=${erreur}` : await suiteApresConnexion());
}

function redirection(chemin: string) {
  return NextResponse.redirect(`${config.publicUrl}${chemin}`, 303);
}

function texte(valeur: FormDataEntryValue | null): string | null {
  return typeof valeur === "string" ? valeur : null;
}

function lireNomApple(valeur: FormDataEntryValue | null): { prenom?: string; nom?: string } {
  if (typeof valeur !== "string") return {};
  try {
    const user = JSON.parse(valeur) as { name?: { firstName?: string; lastName?: string } };
    return { prenom: user.name?.firstName, nom: user.name?.lastName };
  } catch {
    return {};
  }
}
