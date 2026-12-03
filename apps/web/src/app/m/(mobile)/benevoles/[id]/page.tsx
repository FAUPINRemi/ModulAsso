import type { Metadata } from "next";
import { FicheBenevole } from "@/features/benevoles/components/FicheBenevole";

export const metadata: Metadata = { title: "Fiche bénévole" };

export default async function FicheBenevolePage({ params }: { params: Promise<{ id: string }> }) {
  return <FicheBenevole id={(await params).id} />;
}
