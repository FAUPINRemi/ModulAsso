import type { Metadata } from "next";
import { TableauDeBord } from "@/features/dashboard/components/TableauDeBord";

export const metadata: Metadata = { title: "Tableau de bord" };

export default function TableauDeBordMobilePage() {
  return <TableauDeBord />;
}
