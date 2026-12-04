import type { Metadata } from "next";
import { EnDeveloppement } from "@/components/feedback/EnDeveloppement";

export const metadata: Metadata = { title: "Matériel" };

export default function MaterielPage() {
  return <EnDeveloppement titre="Matériel" retour={"/plus"} />;
}
