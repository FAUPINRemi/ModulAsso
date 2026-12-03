import { buttonClasses } from "@/components/ui/Button/Button";
import { fournisseursActifs } from "@/features/auth/externe";
import { IconeApple, IconeGoogle } from "./icones";

const LIBELLES = {
  google: { texte: "Continuer avec Google", Icone: IconeGoogle },
  apple: { texte: "Continuer avec Apple", Icone: IconeApple },
} as const;

/**
 * Boutons Google et Apple, affichés seulement si le fournisseur est configuré côté API.
 * Simples liens <a> (pas next/link) : un préchargement lancerait la redirection en douce.
 */
export async function BoutonsExternes() {
  const fournisseurs = await fournisseursActifs();
  if (fournisseurs.length === 0) return null;

  return (
    <>
      <div className="flex flex-col gap-2.5">
        {fournisseurs.map((f) => {
          const { texte, Icone } = LIBELLES[f];
          return (
            <a key={f} href={`/auth/${f}`} className={buttonClasses("secondary", "lg", true)}>
              <Icone />
              {texte}
            </a>
          );
        })}
      </div>
      <p className="flex items-center gap-3 text-sm text-muted">
        <span className="h-px flex-1 bg-line" aria-hidden />
        ou avec votre e-mail
        <span className="h-px flex-1 bg-line" aria-hidden />
      </p>
    </>
  );
}
