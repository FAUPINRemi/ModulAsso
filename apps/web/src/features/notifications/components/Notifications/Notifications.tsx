import { BellOff } from "lucide-react";
import type { ReactNode } from "react";
import { EnTetePage } from "@/components/layout/EnTetePage";
import { LigneNotification, type Notification } from "@/features/notifications/components/LigneNotification";
import { toutMarquerLuAction } from "@/features/notifications/actions";
import { apiFetch } from "@/lib/api";
import { cleJour, heureCourte, momentListe } from "@/lib/dates-messages";
import { jetonAcces, structureCourante } from "@/lib/session";

function Bloc({ titre, action, liste }: { titre: string; action?: ReactNode; liste: Notification[] }) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex min-h-9 items-center justify-between">
        <h2 className="text-[15px] font-bold text-muted">{titre}</h2>
        {action}
      </div>
      <div className="overflow-hidden rounded-2xl border border-line bg-card [&>*+*]:border-t [&>*+*]:border-line">
        {liste.map((n) => (
          <LigneNotification key={n.id} n={n} heure={titre === "Aujourd'hui" ? heureCourte(n.cree_le) : momentListe(n.cree_le)} />
        ))}
      </div>
    </section>
  );
}

/** Maquette M-Notifications : « Aujourd'hui » avec « Tout marquer comme lu », puis « Plus tôt ». */
export async function Notifications() {
  const liste = await apiFetch<Notification[]>("/notifications", {
    jeton: await jetonAcces(),
    structureId: await structureCourante(),
  });
  const aujourdhui = cleJour(new Date());
  const duJour = liste.filter((n) => cleJour(n.cree_le) === aujourdhui);
  const avant = liste.filter((n) => cleJour(n.cree_le) !== aujourdhui);
  const nonLues = liste.some((n) => !n.lue_le);

  const toutLu = nonLues ? (
    <form action={toutMarquerLuAction}>
      <button type="submit" className="flex min-h-9 items-center rounded-lg px-2 text-sm font-bold text-brand-700 hover:bg-brand-50">
        Tout marquer comme lu
      </button>
    </form>
  ) : undefined;

  return (
    <>
      <EnTetePage titre="Notifications" retour="/" />
      <div className="flex max-w-2xl flex-col gap-5">
        {liste.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-card p-8 text-center">
            <BellOff className="size-8 text-muted" aria-hidden />
            <p className="text-base font-bold text-ink">Aucune notification</p>
            <p className="text-[15px] text-muted">Vous serez prévenu ici d&apos;un nouvel événement ou d&apos;un changement de rôle.</p>
          </div>
        )}
        {duJour.length > 0 && <Bloc titre="Aujourd'hui" action={toutLu} liste={duJour} />}
        {avant.length > 0 && <Bloc titre="Plus tôt" action={duJour.length === 0 ? toutLu : undefined} liste={avant} />}
      </div>
    </>
  );
}
