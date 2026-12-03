import type { Metadata } from "next";
import { DispoSemaine } from "@/features/planning/components/DispoSemaine";

export const metadata: Metadata = { title: "Mes disponibilités" };

export default function DisposMobilePage() {
  return <DispoSemaine />;
}
