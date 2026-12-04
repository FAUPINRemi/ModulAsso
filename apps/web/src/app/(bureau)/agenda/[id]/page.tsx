import type { Metadata } from "next";
import { FicheEvenement } from "@/features/planning/components/FicheEvenement";

export const metadata: Metadata = { title: "Événement" };

export default async function FicheEvenementPage({ params }: { params: Promise<{ id: string }> }) {
  return <FicheEvenement id={(await params).id} />;
}
