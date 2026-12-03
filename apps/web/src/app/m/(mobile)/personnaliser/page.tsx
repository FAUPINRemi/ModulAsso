import type { Metadata } from "next";
import { EnDeveloppement } from "@/components/feedback/EnDeveloppement";

export const metadata: Metadata = { title: "Modifier l'accueil" };

export default function PersonnaliserPage() {
  return <EnDeveloppement titre="Modifier l'accueil" retour={"/"} />;
}
