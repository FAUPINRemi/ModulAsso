import type { Metadata } from "next";
import { NouvelEvenement } from "@/features/planning/components/NouvelEvenement";

export const metadata: Metadata = { title: "Nouvel événement" };

export default function NouvelEvenementPage() {
  return <NouvelEvenement />;
}
