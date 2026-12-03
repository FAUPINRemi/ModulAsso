import type { Metadata } from "next";
import { Benevoles, lireVueBenevoles } from "@/features/benevoles/components/Benevoles";

export const metadata: Metadata = { title: "Bénévoles" };

export default async function BenevolesPage({ searchParams }: { searchParams: Promise<{ vue?: string }> }) {
  return <Benevoles vue={lireVueBenevoles((await searchParams).vue)} />;
}
