import { NextResponse, type NextRequest } from "next/server";
import { commencer, estFournisseur } from "@/features/auth/externe";
import { config } from "@/lib/config";

// GET /auth/google ou /auth/apple : redirige vers la page de connexion du fournisseur.
export async function GET(_requete: NextRequest, { params }: { params: Promise<{ fournisseur: string }> }) {
  const { fournisseur } = await params;
  if (!estFournisseur(fournisseur)) return NextResponse.redirect(`${config.publicUrl}/connexion`);

  try {
    return NextResponse.redirect(await commencer(fournisseur));
  } catch {
    return NextResponse.redirect(`${config.publicUrl}/connexion?erreur=indisponible`);
  }
}
