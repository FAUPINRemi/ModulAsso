import type { Metadata } from "next";
import { EnDeveloppement } from "@/components/feedback/EnDeveloppement";

export const metadata: Metadata = { title: "Importer" };

export default function ImporterPage() {
  return <EnDeveloppement titre="Importer" retour={"/plus"} />;
}
