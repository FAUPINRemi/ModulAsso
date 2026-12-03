import type { Metadata } from "next";
import { AucuneAsso } from "@/features/structure/components/AucuneAsso";

export const metadata: Metadata = { title: "Aucune association" };

// Protégée par le proxy comme /choisir-structure, qui renvoie ici quand rien n'est ouvert.
export default function AucuneAssoPage() {
  return <AucuneAsso />;
}
