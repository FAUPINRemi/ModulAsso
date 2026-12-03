import Link from "next/link";
import { ChevronRight, Mail, Building2 } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button/ButtonLink";
import { Card } from "@/components/ui/Card";

/** Maquette M-Bienvenue : premier écran d'une personne sans session. */
export function Bienvenue() {
  return (
    <div className="flex flex-col gap-4">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-ink">Bienvenue</h1>
        <p className="mt-1 text-muted">L&apos;outil simple pour organiser votre association.</p>
      </div>

      <Card className="flex items-start gap-3">
        <Mail className="mt-0.5 size-6 shrink-0 text-brand-700" aria-hidden />
        <div>
          <p className="font-semibold text-ink">J&apos;ai reçu une invitation</p>
          <p className="text-sm text-muted">Ouvrez le lien reçu par e-mail ou SMS : il vous amène directement ici.</p>
        </div>
      </Card>

      <Link href="/creer-mon-asso" className="rounded-2xl focus-visible:outline-2 focus-visible:outline-brand-600">
        <Card className="flex items-center gap-3 transition-colors hover:bg-brand-50">
          <Building2 className="size-6 shrink-0 text-brand-700" aria-hidden />
          <div className="flex-1">
            <p className="font-semibold text-ink">Créer mon association</p>
            <p className="text-sm text-muted">Nous validons la demande, puis vous invitez votre équipe.</p>
          </div>
          <ChevronRight className="size-5 text-muted" aria-hidden />
        </Card>
      </Link>

      <ButtonLink href="/connexion" variant="secondary" size="lg" full>
        J&apos;ai déjà un compte
      </ButtonLink>
    </div>
  );
}
