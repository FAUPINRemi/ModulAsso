import type { Metadata } from "next";
import { MarqueAlveo } from "@/components/ui/Logo";
import { ButtonLink } from "@/components/ui/Button/ButtonLink";
import { invitationValide } from "@/features/invitations/attente";
import { RejoindreForm } from "@/features/invitations/components/RejoindreForm";
import { apiFetch } from "@/lib/api";
import { jetonAcces } from "@/lib/session";

export const metadata: Metadata = { title: "Invitation" };

type Apercu = { structure_nom: string; role_libelle: string; email: string | null };

async function lireApercu(s: string, t: string): Promise<Apercu | null> {
  return apiFetch<Apercu>(`/invitations/apercu?structure=${s}&jeton=${t}`).catch(() => null);
}

// Lien reçu par un bénévole : /invitation?s=<asso>&t=<jeton>. Page publique.
export default async function InvitationPage({ searchParams }: { searchParams: Promise<{ s?: string; t?: string }> }) {
  const { s, t } = await searchParams;
  const apercu = invitationValide(s, t) ? await lireApercu(s, t as string) : null;
  const connecte = Boolean(await jetonAcces());

  return (
    <div className="flex flex-1 flex-col gap-5 px-6 pt-14 pb-6">
      <MarqueAlveo />
      {apercu === null ? (
        <>
          <div>
            <h1 className="text-[28px] leading-tight font-bold text-ink">Lien expiré</h1>
            <p className="mt-1.5 text-muted">Ce lien n&apos;est plus valable ou a déjà servi. Demandez-en un nouveau au bureau de votre asso.</p>
          </div>
          <ButtonLink href="/" variant="secondary" size="lg" full>
            Revenir à l&apos;accueil
          </ButtonLink>
        </>
      ) : (
        <>
          <div>
            <p className="text-[15px] text-muted">Vous êtes invité à rejoindre</p>
            <h1 className="text-[28px] leading-tight font-bold text-ink">{apercu.structure_nom}</h1>
            <p className="mt-1.5 text-muted">en tant que {apercu.role_libelle.toLowerCase()}.</p>
          </div>
          <RejoindreForm s={s as string} t={t as string} nomAsso={apercu.structure_nom} connecte={connecte} emailInvite={apercu.email} />
        </>
      )}
    </div>
  );
}
