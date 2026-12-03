import type { Metadata } from "next";
import { EnDeveloppement } from "@/components/feedback/EnDeveloppement";

export const metadata: Metadata = { title: "Documents" };

export default function DocumentsPage() {
  return <EnDeveloppement titre="Documents" retour={"/plus"} />;
}
