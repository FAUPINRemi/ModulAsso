import { ChevronLeft, Plus } from "lucide-react";
import Link from "next/link";
import { Fil } from "@/features/messagerie/components/Fil";
import { ListeConversations } from "@/features/messagerie/components/ListeConversations";
import { conversationEtMessages, listeConversations } from "@/features/messagerie/donnees";
import { sousTitre } from "@/features/messagerie/sous-titre";

/** Maquette M-Messages : titre, « Nouvelle », recherche et conversations par section. */
export async function MessagesMobile() {
  const conversations = await listeConversations();
  return (
    <>
      <header className="mb-4 flex items-center gap-2.5">
        <h1 className="flex-1 text-2xl leading-tight font-bold text-ink">Messages</h1>
        <Link
          href="/m/messagerie/nouvelle"
          className="flex min-h-11 items-center gap-1.5 rounded-[14px] bg-brand-600 px-4 text-[15px] font-bold text-card hover:bg-brand-700"
        >
          <Plus className="size-5" aria-hidden />
          Nouvelle
        </Link>
      </header>
      <ListeConversations conversations={conversations} base="/m/messagerie" variante="mobile" />
    </>
  );
}

/** Maquette M-Conversation : plein écran, en-tête blanc avec retour, fil et champ d'écriture. */
export async function ConversationMobile({ id }: { id: string }) {
  const { conversation, messages } = await conversationEtMessages(id);
  return (
    <div className="fixed inset-0 z-40 mx-auto flex max-w-md flex-col bg-canvas">
      <header className="flex flex-none items-center gap-1 border-b border-line bg-card px-1.5 py-1.5">
        <Link href="/m/messagerie" aria-label="Retour aux messages" className="flex size-12 flex-none items-center justify-center rounded-xl text-ink hover:bg-brand-50">
          <ChevronLeft className="size-6" aria-hidden />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[17px] leading-tight font-bold text-ink">{conversation.nom}</h1>
          <p className="truncate text-[13px] text-muted">{sousTitre(conversation)}</p>
        </div>
      </header>
      <Fil
        conversationId={conversation.id}
        monMembreId={conversation.mon_membre_id}
        messagesInitiaux={messages}
        variante="mobile"
        invite="Écrire un message"
      />
    </div>
  );
}
