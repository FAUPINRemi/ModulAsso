import { type Message, nomPersonne, ROLES_COURTS } from "@/features/messagerie/types";
import { cx } from "@/lib/cx";
import { heureCourte } from "@/lib/dates-messages";

/** Bulle de message : les miennes à droite (fond vert clair), les autres à gauche avec initiale, nom et rôle. */
export function Bulle({ message: m, moi, suite, mobile }: { message: Message; moi: boolean; suite: boolean; mobile: boolean }) {
  const nom = nomPersonne(m);
  const role = ROLES_COURTS[m.role_code] ?? m.role_code;
  const heure = heureCourte(m.cree_le);

  if (moi) {
    return (
      <div className={cx("flex flex-col items-end", !suite && "mt-2")}>
        <p className="max-w-[80%] rounded-[18px_18px_6px_18px] bg-brand-100 px-3.5 py-2.5 text-base whitespace-pre-line text-ink [overflow-wrap:anywhere]">
          {m.contenu}
        </p>
        <span className="mt-0.5 text-xs text-muted">
          <span className="sr-only">Vous, </span>
          {heure}
        </span>
      </div>
    );
  }

  const taille = mobile ? "size-8 text-sm" : "size-9 text-[15px]";
  return (
    <div className={cx("flex items-end gap-2", !suite && "mt-2")}>
      <span aria-hidden className={cx("flex flex-none items-center justify-center rounded-full bg-off-soft font-bold text-ink", taille, suite && "invisible")}>
        {nom.charAt(0).toUpperCase()}
      </span>
      <div className="flex max-w-[80%] flex-col items-start">
        <div className="rounded-[18px_18px_18px_6px] border border-line bg-card px-3.5 py-2.5">
          {!suite && (
            <p className="mb-0.5 text-[13px] font-bold text-ink">
              {nom} <span className="font-medium text-muted">· {role}</span>
            </p>
          )}
          <p className="text-base whitespace-pre-line text-ink [overflow-wrap:anywhere]">{m.contenu}</p>
        </div>
        <span className="mt-0.5 text-xs text-muted">{heure}</span>
      </div>
    </div>
  );
}
