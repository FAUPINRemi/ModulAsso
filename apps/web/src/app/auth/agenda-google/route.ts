import { NextResponse, type NextRequest } from "next/server";
import { commencerLiaison } from "@/features/agenda-google/liaison";
import { config } from "@/lib/config";
import { jetonAcces } from "@/lib/session";

// GET /auth/agenda-google?vue=mobile : envoie vers Google pour relier son agenda (session requise).
export async function GET(requete: NextRequest) {
  const vue = requete.nextUrl.searchParams.get("vue") === "mobile" ? "mobile" : "bureau";
  const agenda = `${config.publicUrl}${vue === "mobile" ? "/m/agenda" : "/agenda"}`;
  if (!(await jetonAcces())) return NextResponse.redirect(`${config.publicUrl}/connexion`);
  try {
    return NextResponse.redirect(await commencerLiaison(vue));
  } catch {
    return NextResponse.redirect(`${agenda}?google=indisponible`);
  }
}
