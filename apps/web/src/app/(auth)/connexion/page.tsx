import type { Metadata } from "next";
import { MarqueAlveo } from "@/components/ui/Logo";
import { BoutonsExternes } from "@/features/auth/components/BoutonsExternes";
import { ConnexionForm } from "@/features/auth/components/ConnexionForm";

export const metadata: Metadata = { title: "Connexion" };

const ERREURS: Record<string, string> = {
  externe: "La connexion n'a pas abouti. Réessayez.",
  compte: "Un compte existe déjà avec cet e-mail. Connectez-vous avec votre mot de passe.",
  indisponible: "Cette connexion n'est pas disponible pour le moment.",
};

// Maquette M-Connexion : Google et Apple d'abord, puis e-mail et mot de passe.
export default async function ConnexionPage({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const message = erreur ? ERREURS[erreur] : undefined;

  return (
    <div className="flex flex-1 flex-col gap-5 px-6 pt-14 pb-6">
      <MarqueAlveo />
      <div>
        <h1 className="text-[28px] font-bold leading-tight text-ink">Bonjour</h1>
        <p className="mt-1.5 text-muted">Connectez-vous pour retrouver votre association.</p>
      </div>

      {message && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger-strong">
          {message}
        </p>
      )}

      <BoutonsExternes />
      <ConnexionForm />

      <p className="mt-auto text-center text-sm text-muted">
        Pas encore de compte ? Demandez un lien d&apos;invitation au bureau de votre asso.
      </p>
    </div>
  );
}
