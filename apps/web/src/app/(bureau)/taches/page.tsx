import type { Metadata } from "next";
import { TachesListe } from "@/features/planning/components/TachesListe";

export const metadata: Metadata = { title: "Tâches" };

export default function TachesPage() {
  return <TachesListe />;
}
