import type { Metadata } from "next";
import AuthLayout from "@/app/(auth)/layout";
import { AucuneAsso } from "@/features/structure/components/AucuneAsso";

export const metadata: Metadata = { title: "Aucune association" };

// Comme m/choisir-structure : sans asso, pas de BottomNav.
export default function AucuneAssoMobilePage() {
  return (
    <AuthLayout>
      <AucuneAsso />
    </AuthLayout>
  );
}
