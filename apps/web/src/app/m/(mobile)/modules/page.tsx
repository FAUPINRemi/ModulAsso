import type { Metadata } from "next";
import { ModulesListe } from "@/features/modules/components/ModulesListe";

export const metadata: Metadata = { title: "Modules" };

export default function ModulesPage() {
  return <ModulesListe />;
}
