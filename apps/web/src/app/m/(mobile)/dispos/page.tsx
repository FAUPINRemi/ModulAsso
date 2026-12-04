import type { Metadata } from "next";
import { DispoSemaine, lundiDe } from "@/features/planning/components/DispoSemaine";

export const metadata: Metadata = { title: "Mes disponibilités" };

export default async function DisposMobilePage({ searchParams }: { searchParams: Promise<{ semaine?: string }> }) {
  return <DispoSemaine lundi={lundiDe((await searchParams).semaine)} />;
}
