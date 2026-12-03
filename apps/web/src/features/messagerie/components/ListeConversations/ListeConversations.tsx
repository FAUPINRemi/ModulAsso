"use client";

import { Flag, Search, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Pastille } from "@/components/ui/Pastille";
import type { ConversationResume } from "@/features/messagerie/types";
import { cx } from "@/lib/cx";
import { momentListe } from "@/lib/dates-messages";

type Props = {
  conversations: ConversationResume[];
  /** "/m/messagerie" ou "/messagerie". */
  base: string;
  variante: "mobile" | "bureau";
  actifId?: string;
};

const sansAccents = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Liste des maquettes M-Messages et B-Messagerie : recherche, puis « Événements » et « Équipes et groupes ». */
export function ListeConversations({ conversations, base, variante, actifId }: Props) {
  const [recherche, setRecherche] = useState("");
  const filtre = sansAccents(recherche.trim());
  const visibles = filtre ? conversations.filter((c) => sansAccents(c.nom).includes(filtre)) : conversations;
  const sections = [
    { titre: "Événements", liste: visibles.filter((c) => c.type === "evenement") },
    { titre: "Équipes et groupes", liste: visibles.filter((c) => c.type !== "evenement") },
  ].filter((s) => s.liste.length > 0);
  const mobile = variante === "mobile";

  return (
    <div className="flex flex-col gap-4">
      <label className="relative block">
        <span className="sr-only">Chercher une conversation</span>
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted" aria-hidden />
        <input
          type="search"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          placeholder="Chercher une conversation"
          className="min-h-12 w-full rounded-[14px] border border-line bg-card pr-3 pl-11 text-base text-ink placeholder:text-muted focus:border-brand-600 focus:outline-none"
        />
      </label>

      {conversations.length === 0 && (
        <p className="rounded-2xl border border-line bg-card p-4 text-[15px] text-muted">
          Aucune conversation. Lancez-en une avec « Nouvelle », ou ouvrez la discussion d&apos;un événement depuis l&apos;agenda.
        </p>
      )}
      {conversations.length > 0 && sections.length === 0 && (
        <p className="px-1 text-[15px] text-muted">Aucune conversation ne porte ce nom.</p>
      )}

      {sections.map((s) => (
        <section key={s.titre} className="flex flex-col gap-2">
          <h2 className="px-1 text-[13px] font-bold tracking-wide text-muted uppercase">{s.titre}</h2>
          <ul className={cx(mobile ? "overflow-hidden rounded-2xl border border-line bg-card [&>*+*]:border-t [&>*+*]:border-line" : "flex flex-col gap-1")}>
            {s.liste.map((c) => (
              <li key={c.id}>
                <Ligne c={c} href={`${base}/${c.id}`} actif={c.id === actifId} mobile={mobile} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Ligne({ c, href, actif, mobile }: { c: ConversationResume; href: string; actif: boolean; mobile: boolean }) {
  const nonLus = Number(c.non_lus) || 0;
  const nonLu = nonLus > 0;
  const evenement = c.type === "evenement";
  const Icone = evenement ? Flag : Users;
  const auteur = c.dernier_de_moi ? "Vous" : c.dernier_auteur;
  const apercu = c.dernier_message ? `${auteur ? `${auteur} : ` : ""}${c.dernier_message}` : "Aucun message pour l'instant";

  return (
    <Link
      href={href}
      aria-current={actif ? "page" : undefined}
      className={cx(
        "flex items-center gap-3 px-3.5 py-3",
        mobile ? "hover:bg-brand-50" : "rounded-[14px] hover:bg-card",
        actif && "bg-card ring-2 ring-brand-600 ring-inset",
      )}
    >
      <span aria-hidden className={cx("flex size-11 flex-none items-center justify-center rounded-[14px]", evenement ? "bg-brand-50 text-brand-700" : "bg-off-soft text-ink")}>
        <Icone className="size-[22px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="min-w-0 flex-1 truncate text-base font-bold text-ink">{c.nom}</span>
          {c.dernier_message_le && (
            <span className={cx("flex-none text-[13px]", nonLu ? "font-bold text-brand-700" : "text-muted")}>{momentListe(c.dernier_message_le)}</span>
          )}
        </span>
        <span className="mt-0.5 flex items-center gap-2">
          <span className={cx("min-w-0 flex-1 truncate text-sm", nonLu ? "font-bold text-ink" : "text-muted")}>{apercu}</span>
          <Pastille n={nonLus} libelle={nonLus > 1 ? "messages non lus" : "message non lu"} />
        </span>
      </span>
    </Link>
  );
}
