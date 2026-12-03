import { CalendarDays, MessageCircle, Plus } from "lucide-react";
import Link from "next/link";
import { Fil } from "@/features/messagerie/components/Fil";
import { ListeConversations } from "@/features/messagerie/components/ListeConversations";
import { conversationEtMessages, listeConversations } from "@/features/messagerie/donnees";
import { sousTitre } from "@/features/messagerie/sous-titre";
import { type ConversationDetail, nomPersonne, ROLES_COURTS } from "@/features/messagerie/types";

/** Maquette B-Messagerie : liste (300px), fil, puis « À propos » de la conversation. */
export async function MessagerieBureau({ id }: { id?: string }) {
  const [conversations, ouverte] = await Promise.all([listeConversations(), id ? conversationEtMessages(id) : null]);

  return (
    <div data-pleine-page className="grid h-dvh grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)_280px]">
      <aside aria-label="Conversations" className="flex min-h-0 flex-col gap-4 overflow-y-auto border-r border-line bg-canvas px-4 py-6">
        <div className="flex items-center gap-2">
          <h1 className="flex-1 text-[26px] leading-tight font-bold text-ink">Messagerie</h1>
          <Link href="/messagerie/nouvelle" aria-label="Nouvelle conversation" className="flex size-11 flex-none items-center justify-center rounded-xl bg-brand-600 text-card hover:bg-brand-700">
            <Plus className="size-5" aria-hidden />
          </Link>
        </div>
        <ListeConversations conversations={conversations} base="/messagerie" variante="bureau" actifId={id} />
      </aside>

      {ouverte ? (
        <>
          <section aria-label={ouverte.conversation.nom} className="flex min-h-0 flex-col bg-canvas">
            <header className="flex-none border-b border-line bg-card px-8 py-4">
              <h2 className="text-[19px] leading-tight font-bold text-ink">{ouverte.conversation.nom}</h2>
              <p className="text-sm text-muted">{sousTitre(ouverte.conversation)}</p>
            </header>
            <Fil
              conversationId={ouverte.conversation.id}
              monMembreId={ouverte.conversation.mon_membre_id}
              messagesInitiaux={ouverte.messages}
              variante="bureau"
              invite={`Écrire à ${ouverte.conversation.nom}`}
            />
          </section>
          <APropos conversation={ouverte.conversation} />
        </>
      ) : (
        <section className="flex flex-col items-center justify-center gap-2 bg-canvas p-8 text-center xl:col-span-2">
          <MessageCircle className="size-10 text-muted" aria-hidden />
          <p className="text-lg font-bold text-ink">Choisissez une conversation</p>
          <p className="max-w-sm text-[15px] text-muted">Ou lancez-en une nouvelle avec le bouton « + ».</p>
        </section>
      )}
    </div>
  );
}

function APropos({ conversation: c }: { conversation: ConversationDetail }) {
  return (
    <aside aria-label="À propos" className="hidden min-h-0 flex-col gap-5 overflow-y-auto border-l border-line bg-card px-5 py-6 xl:flex">
      <h2 className="text-[17px] font-bold text-ink">À propos</h2>
      {c.evenement_id && (
        <Link href={`/agenda/${c.evenement_id}`} className="flex min-h-11 items-center gap-2 rounded-xl border border-line px-3 text-[15px] font-bold text-brand-700 hover:bg-brand-50">
          <CalendarDays className="size-5" aria-hidden />
          Voir l&apos;événement
        </Link>
      )}
      <section className="flex flex-col gap-2">
        <h3 className="text-[13px] font-bold tracking-wide text-muted uppercase">Membres ({c.participants.length})</h3>
        <ul className="flex flex-col gap-2.5">
          {c.participants.map((p) => (
            <li key={p.membre_id} className="flex items-center gap-2.5">
              <span aria-hidden className="flex size-9 flex-none items-center justify-center rounded-full bg-off-soft text-[15px] font-bold text-ink">
                {nomPersonne(p).charAt(0).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-bold text-ink">
                  {nomPersonne(p)}
                  {p.membre_id === c.mon_membre_id && <span className="font-medium text-muted"> (vous)</span>}
                </span>
                <span className="block text-[13px] text-muted">{ROLES_COURTS[p.role_code] ?? p.role_code}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}
