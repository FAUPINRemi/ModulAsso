import type { Metadata } from "next";
import { Agenda, lireVue } from "@/features/planning/components/Agenda";

export const metadata: Metadata = { title: "Agenda" };

export default async function AgendaMobilePage({ searchParams }: { searchParams: Promise<{ vue?: string }> }) {
  return <Agenda vue={lireVue((await searchParams).vue)} />;
}
