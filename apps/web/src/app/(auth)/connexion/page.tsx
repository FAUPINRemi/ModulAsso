import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = { title: "Connexion" };

// Page provisoire : le formulaire arrive avec l'API (étape feature/socle).
export default function ConnexionPage() {
  return (
    <Card className="flex flex-col gap-2 text-center">
      <h1 className="text-xl font-bold">Connexion</h1>
      <p className="text-sm text-muted">La connexion sera disponible quand l'API sera branchée.</p>
    </Card>
  );
}
