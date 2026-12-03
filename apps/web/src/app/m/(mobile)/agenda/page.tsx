import type { Metadata } from "next";
import { AgendaListe } from "@/features/planning/components/AgendaListe";

export const metadata: Metadata = { title: "Agenda" };

export default function AgendaMobilePage() {
  return <AgendaListe />;
}
