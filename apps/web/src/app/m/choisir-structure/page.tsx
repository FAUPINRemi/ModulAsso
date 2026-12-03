import type { Metadata } from "next";
import AuthLayout from "@/app/(auth)/layout";
import { SelecteurStructure } from "@/features/structure/components/SelecteurStructure";

export const metadata: Metadata = { title: "Choisir une structure" };

// Pas dans le groupe (bureau)/(mobile) : avant d'avoir une structure, ni le TopBar ni le
// BottomNav n'ont de sens. On reprend juste la mise en page centrée de la connexion.
export default function ChoisirStructureMobilePage() {
  return (
    <AuthLayout>
      <SelecteurStructure />
    </AuthLayout>
  );
}
