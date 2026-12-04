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
      {pending ? "Ouverture…" : "Ouvrir la conversation de l'événement"}
    </button>
  );
}

/** Ouvre la conversation de l'événement (créée avec lui ; le membre y entre s'il n'y est pas). */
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