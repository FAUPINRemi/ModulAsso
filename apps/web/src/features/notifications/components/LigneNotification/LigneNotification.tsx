"use client";

import { Bell, CalendarDays, MessageCircle, UserCog, UserPlus } from "lucide-react";
import { LienVue } from "@/components/layout/Vue";
import { marquerLueAction } from "@/features/notifications/actions";
import { cx } from "@/lib/cx";

export type Notification = { id: string; titre: string; contenu: string | null; lien: string | null; lue_le: string | null; cree_le: string };

/** L'icône suit la page ouverte par la notification. */
function Icone({ lien }: { lien: string | null }) {
  const classe = "size-5";
  if (lien?.startsWith("/agenda")) return <CalendarDays className={classe} />;
  if (lien?.startsWith("/benevoles")) return <UserPlus className={classe} />;
  if (lien?.startsWith("/messagerie")) return <MessageCircle className={classe} />;
  if (lien?.startsWith("/profil")) return <UserCog className={classe} />;
  return <Bell className={classe} />;
}

/** Ligne de la maquette M-Notifications : tuile 40px, titre en gras tant que non lue, fond teinté. */
export function LigneNotification({ n, heure }: { n: Notification; heure: string }) {
  const nonLue = !n.lue_le;
  const lien = n.lien?.startsWith("/") && !n.lien.startsWith("//") ? n.lien : "/notifications";

  return (
    <LienVue
      href={lien}
      onClick={() => {
        if (nonLue) void marquerLueAction(n.id);
      }}
      className={cx("flex items-start gap-3 px-4 py-3.5 hover:bg-brand-50", nonLue && "bg-brand-50/40")}
    >
      <span aria-hidden className={cx("flex size-10 flex-none items-center justify-center rounded-xl", nonLue ? "bg-brand-50 text-brand-700" : "bg-off-soft text-muted")}>
        <Icone lien={n.lien} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cx("block text-base text-ink", nonLue ? "font-bold" : "font-medium")}>
          {nonLue && <span className="sr-only">Non lue : </span>}
          {n.titre}
        </span>
        {n.contenu && <span className="block text-sm text-muted">{n.contenu}</span>}
      </span>
      <span className="flex-none text-[13px] text-muted">{heure}</span>
    </LienVue>
  );
}
