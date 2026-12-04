import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { lireMoi } from "@/features/admin/donnees";

export const metadata: Metadata = { title: { default: "Console plateforme", template: "%s · Console Alvéo" } };

// Console de l'équipe Alvéo (super admin). Hors asso : pas de colonne ni de barre du bas.
// Une page introuvable pour les autres comptes : on ne révèle pas qu'elle existe.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const moi = await lireMoi().catch(() => null);
  if (!moi?.est_super_admin) notFound();

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-[1120px] items-center gap-3 px-4 py-3 sm:px-10">
          <span aria-hidden className="flex size-9 items-center justify-center rounded-xl bg-brand-900 text-white">
            <ShieldCheck className="size-5" />
          </span>
          <p className="flex-1 font-bold text-ink">Alvéo · équipe</p>
          <Link href="/" className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-[15px] font-bold text-ink hover:bg-brand-50">
            <ArrowLeft className="size-5" aria-hidden />
            Retour à l&apos;app
          </Link>
        </div>
      </header>
      <main id="contenu" className="mx-auto max-w-[1120px] px-4 py-8 sm:px-10">
        {children}
      </main>
    </div>
  );
}
