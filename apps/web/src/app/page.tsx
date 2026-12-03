import AuthLayout from "@/app/(auth)/layout";
import { Bienvenue } from "@/features/structure/components/Bienvenue";
import { jetonAcces, structureCourante } from "@/lib/session";
import { redirect } from "next/navigation";

// Sans session, le proxy laisse passer "/" : c'est l'écran Bienvenue.
// Connecté en bureau (le mobile est déjà parti vers /m), reste à vérifier qu'une structure
// a été choisie (en-tête X-Structure de tous les appels API suivants).
export default async function Home() {
  if (!(await jetonAcces())) {
    return (
      <AuthLayout>
        <Bienvenue />
      </AuthLayout>
    );
  }
  redirect((await structureCourante()) ? "/tableau-de-bord" : "/choisir-structure");
}
