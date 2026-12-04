import { NextResponse, type NextRequest } from "next/server";
import { terminerLiaison } from "@/features/agenda-google/liaison";
import { config } from "@/lib/config";

// Google revient ici (?code=&state=) après l'accord pour l'agenda.
export async function GET(requete: NextRequest) {
  const q = requete.nextUrl.searchParams;
  return NextResponse.redirect(`${config.publicUrl}${await terminerLiaison(q.get("code"), q.get("state"))}`, 303);
}
