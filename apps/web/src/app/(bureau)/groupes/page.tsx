import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GroupesListe } from "@/features/planning/components/GroupesListe";
import { estDirigeant } from "@/lib/role";

export const metadata: Metadata = { title: "Groupes" };

export default async function GroupesPage() {
  if (!(await estDirigeant())) {
    notFound();
  }

  return <GroupesListe />;
}
