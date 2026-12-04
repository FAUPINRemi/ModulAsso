"use client";

import { SendHorizontal } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { EVENEMENT_MESSAGE } from "@/components/feedback/TempsReel";
import { envoyerMessageAction, marquerLuAction } from "@/features/messagerie/actions";
import type { Message } from "@/features/messagerie/types";
import { cx } from "@/lib/cx";
import { cleJour, libelleJour } from "@/lib/dates-messages";
import { Bulle } from "./Bulle";

type Props = {
  conversationId: string;
  monMembreId: string;
  messagesInitiaux: Message[];
  variante: "mobile" | "bureau";
  /** Texte du champ : « Écrire un message » (mobile), « Écrire à Équipe buvette » (bureau). */
  invite: string;
};

const fusionner = (a: Message[], b: Message[]) => {
  const parId = new Map<string, Message>();
  for (const m of [...a, ...b]) parId.set(m.id, m);
  return [...parId.values()].sort((x, y) => x.cree_le.localeCompare(y.cree_le));
};

/** Fil des maquettes M-Conversation et B-Messagerie : bulles, séparateurs de jour, envoi, messages reçus en direct. */
export function Fil({ conversationId, monMembreId, messagesInitiaux, variante, invite }: Props) {
  const [recus, setRecus] = useState<Message[]>([]);
  const [texte, setTexte] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, demarrer] = useTransition();
  const bas = useRef<HTMLDivElement>(null);
  const messages = useMemo(() => fusionner(messagesInitiaux, recus), [messagesInitiaux, recus]);
  const mobile = variante === "mobile";

  useEffect(() => {
    const recevoir = (e: Event) => {
      const { conversation_id, message } = (e as CustomEvent<{ conversation_id: string; message: Message }>).detail ?? {};
      if (conversation_id !== conversationId || !message) return;
      setRecus((r) => fusionner(r, [message]));
      if (message.membre_id !== monMembreId) void marquerLuAction(conversationId);
    };
    window.addEventListener(EVENEMENT_MESSAGE, recevoir);
    return () => window.removeEventListener(EVENEMENT_MESSAGE, recevoir);
  }, [conversationId, monMembreId]);

  useEffect(() => {
    bas.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  const envoyer = () => {
    const contenu = texte.trim();
    if (!contenu || envoi) return;
    setErreur(null);
    demarrer(async () => {
      const resultat = await envoyerMessageAction(conversationId, contenu);
      if ("erreur" in resultat) {
        setErreur(resultat.erreur);
        return;
      }
      setTexte("");
      setRecus((r) => fusionner(r, [resultat]));
    });
  };

  return (
    <>
      <div className={cx("min-h-0 flex-1 overflow-y-auto", mobile ? "px-4 py-4" : "px-8 py-6")}>
        {messages.length === 0 && (
          <p className="mx-auto mt-10 max-w-xs text-center text-[15px] text-muted">Aucun message pour l&apos;instant. Écrivez le premier.</p>
        )}
        <ol className="flex flex-col gap-1.5">
          {messages.map((m, i) => {
            const precedent = messages[i - 1];
            const nouveauJour = !precedent || cleJour(precedent.cree_le) !== cleJour(m.cree_le);
            const moi = m.membre_id === monMembreId;
            const suite = !nouveauJour && precedent?.membre_id === m.membre_id;
            return (
              <li key={m.id} className="flex flex-col">
                {nouveauJour && (
                  <p className="my-3 self-center rounded-full bg-off-soft px-3 py-1 text-[13px] font-bold text-muted">{libelleJour(m.cree_le)}</p>
                )}
                <Bulle message={m} moi={moi} suite={suite} mobile={mobile} />
              </li>
            );
          })}
        </ol>
        <div ref={bas} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          envoyer();
        }}
        className={cx("flex-none border-t border-line bg-card", mobile ? "px-3 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]" : "px-8 py-4")}
      >
        {erreur && <p role="alert" className="mb-2 text-sm font-bold text-danger-strong">{erreur}</p>}
        <div className="flex items-center gap-2.5">
          <label className="sr-only" htmlFor={`message-${conversationId}`}>{invite}</label>
          <input
            id={`message-${conversationId}`}
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
            placeholder={invite}
            maxLength={4000}
            autoComplete="off"
            className={cx(
              "min-h-12 min-w-0 flex-1 border border-line bg-canvas px-4 text-base text-ink placeholder:text-muted focus:border-brand-600 focus:outline-none",
              mobile ? "rounded-xl" : "rounded-full",
            )}
          />
          {mobile ? (
            <button type="submit" disabled={envoi || !texte.trim()} aria-label="Envoyer" className="flex size-[52px] flex-none items-center justify-center rounded-full bg-brand-600 text-card hover:bg-brand-700 disabled:opacity-50">
              <SendHorizontal className="size-[22px]" aria-hidden />
            </button>
          ) : (
            <button type="submit" disabled={envoi || !texte.trim()} className="flex min-h-12 flex-none items-center gap-2 rounded-full bg-brand-600 px-5 text-base font-bold text-card hover:bg-brand-700 disabled:opacity-50">
              <SendHorizontal className="size-5" aria-hidden />
              Envoyer
            </button>
          )}
        </div>
      </form>
    </>
  );
}
