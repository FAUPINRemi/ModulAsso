import type { Metadata } from "next";
import { SelecteurStructure } from "@/features/structure/components/SelecteurStructure";

export const metadata: Metadata = { title: "Choisir une structure" };

// Dans le groupe (auth) pour réutiliser sa mise en page centrée, mais protégée comme
// toute page normale : "/choisir-structure" n'est pas dans PUBLIC_PREFIXES (proxy.ts).
export default function ChoisirStructurePage() {
  return <SelecteurStructure />;
}
