import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";
import { ConnexionForm } from "@/features/auth/components/ConnexionForm";

export const metadata: Metadata = { title: "Connexion" };

export default function ConnexionPage() {
  return (
    <Card className="flex flex-col gap-4">
      <h1 className="text-center text-xl font-bold">Connexion</h1>
      <ConnexionForm />
    </Card>
  );
}
