import Link from "next/link";
import { House, Mail } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button/ButtonLink";
import { MarqueAlveo } from "@/components/ui/Logo";

/** Maquette M-Bienvenue : premier écran d'une personne sans session. */
export function Bienvenue() {
  return (
    <div className="flex flex-1 flex-col gap-[22px] px-6 pt-14 pb-7">
      <MarqueAlveo />
      <div>
        <h1 className="text-[28px] font-bold leading-tight text-ink">L&apos;appli gratuite des petites associations</h1>
        <p className="mt-2 text-muted">Agenda, bénévoles, rappels, stock et matériel, au même endroit.</p>
      </div>

      <div className="mt-auto flex flex-col gap-2.5">
        {/* Pas de lien : l'invitation s'ouvre depuis le lien reçu, qui mène directement à la bonne page. */}
        <div className="flex items-center gap-3.5 rounded-2xl border-2 border-brand-600 bg-brand-50 p-4">
          <Mail className="size-[26px] shrink-0 text-brand-800" aria-hidden />
          <span className="flex-1">
            <span className="block text-[17px] font-bold text-ink">J&apos;ai reçu une invitation</span>
            <span className="block text-sm text-muted">Ouvrez le lien reçu par e-mail, SMS ou WhatsApp</span>
          </span>
        </div>
        <Link
          href="/creer-mon-asso"
          className="flex items-center gap-3.5 rounded-2xl border border-line p-4 transition-colors hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-600"
        >
          <House className="size-[26px] shrink-0 text-brand-800" aria-hidden />
          <span className="flex-1">
            <span className="block text-[17px] font-bold text-ink">Créer mon association</span>
            <span className="block text-sm text-muted">Vous gérez une asso et voulez l&apos;utiliser</span>
          </span>
        </Link>
      </div>

      <ButtonLink href="/connexion" size="lg" full>
        J&apos;ai déjà un compte
      </ButtonLink>
    </div>
  );
}
