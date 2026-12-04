import type { Metadata } from "next";
import { EnDeveloppement } from "@/components/feedback/EnDeveloppement";

export const metadata: Metadata = { title: "Rappels" };

export default function RappelsPage() {
  return <EnDeveloppement titre="Rappels" retour={"/plus"} />;
}
