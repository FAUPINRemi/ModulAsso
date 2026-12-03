import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { CreerAssoForm } from "@/features/structure/components/CreerAssoForm";
import { jetonAcces } from "@/lib/session";

export const metadata: Metadata = { title: "Créer mon association" };

// Maquette M-CreerAsso. Publique (proxy.ts) : on peut créer son asso sans compte.
export default async function CreerAssoPage() {
  const connecte = Boolean(await jetonAcces());
  return (
    <div className="flex flex-1 flex-col gap-4 px-5 pt-3 pb-6">
      <header className="-ml-2.5 flex items-center gap-1">
        <Link
          href="/"
          aria-label="Retour"
          className="flex size-11 items-center justify-center rounded-xl text-ink hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-600"
        >
          <ChevronLeft className="size-[22px]" aria-hidden />
        </Link>
        <h1 className="text-2xl font-bold leading-tight text-ink">Créer mon association</h1>
      </header>
      <CreerAssoForm connecte={connecte} />
    </div>
  );
}
