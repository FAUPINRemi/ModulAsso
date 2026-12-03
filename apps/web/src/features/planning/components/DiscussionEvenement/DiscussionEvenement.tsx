"use client";

import { MessageCircle } from "lucide-react";
import { usePathname } from "next/navigation";
import { useFormStatus } from "react-dom";
import { ouvrirConversationEvenementAction } from "@/features/messagerie/actions";

function Bouton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-line bg-card px-4 text-base font-bold text-brand-700 hover:bg-brand-50 disabled:opacity-60"
    >
      <MessageCircle className="size-5" aria-hidden />
      {pending ? "Ouverture…" : "Discussion de l'événement"}
    </button>
  );
}

/** Ouvre (ou crée au premier clic) la conversation de l'événement, dans la vue courante. */
export function DiscussionEvenement({ evenementId }: { evenementId: string }) {
  const mobile = usePathname().startsWith("/m");
  return (
    <form action={ouvrirConversationEvenementAction}>
      <input type="hidden" name="evenement_id" value={evenementId} />
      <input type="hidden" name="vue" value={mobile ? "mobile" : "bureau"} />
      <Bouton />
    </form>
  );
}