import { Card, CardTitle } from "@/components/ui/Card";
import { PageHeader } from "@/components/layout/PageHeader";
import { DeconnexionBouton } from "@/features/auth/components/DeconnexionBouton";
import { apiFetch } from "@/lib/api";
import { jetonAcces } from "@/lib/session";

type Profil = { email: string; nom: string | null; prenom: string | null };

/** Première preuve que la chaîne complète marche : navigateur, web, API, base. */
export async function TableauDeBord() {
  const jeton = await jetonAcces();
  const profil = await apiFetch<Profil>("/moi", { jeton });
  const nom = [profil.prenom, profil.nom].filter(Boolean).join(" ") || profil.email;

  return (
    <>
      <PageHeader title="Tableau de bord" subtitle={`Bonjour, ${nom}.`} actions={<DeconnexionBouton />} />
      <Card className="flex flex-col gap-1.5">
        <CardTitle>C'est parti</CardTitle>
        <p className="text-sm text-muted">Les modules apparaîtront ici au fur et à mesure.</p>
      </Card>
    </>
  );
}
