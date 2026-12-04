import { Hammer } from "lucide-react";
import { EnTetePage } from "@/components/layout/EnTetePage";

/** Écran prévu dans les maquettes mais dont le backend n'est pas encore codé. */
export function EnDeveloppement({ titre, retour }: { titre: string; retour?: string }) {
  return (
    <>
      <EnTetePage titre={titre} retour={retour} />
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-card px-6 py-12 text-center">
        <span aria-hidden className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-700">
          <Hammer className="size-6" />
        </span>
        <p className="text-lg font-bold text-ink">En développement</p>
        <p className="max-w-sm text-[15px] text-muted">Cet écran arrive bientôt. Il n&apos;est pas encore branché.</p>
      </div>
    </>
  );
}
