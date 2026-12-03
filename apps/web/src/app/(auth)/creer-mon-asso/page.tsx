import type { Metadata } from "next";
import { CreerAssoForm } from "@/features/structure/components/CreerAssoForm";
import { jetonAcces } from "@/lib/session";

export const metadata: Metadata = { title: "Créer mon association" };

// Publique (proxy.ts) : on peut créer son asso sans compte. Connecté, le compte est réutilisé.
export default async function CreerAssoPage() {
  const connecte = Boolean(await jetonAcces());
  return (
    <>
      <div className="text-center">
        <h1 className="text-2xl font-bold text-ink">Créer mon association</h1>
        <p className="mt-1 text-muted">Gratuit. Nous validons chaque demande sous 48 h.</p>
      </div>
      <CreerAssoForm connecte={connecte} />
    </>
  );
}
