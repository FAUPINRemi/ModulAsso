import { cx } from "@/lib/cx";

/** « 9+ » au-delà de 9, comme les pastilles des maquettes. */
export const textePastille = (n: number) => (n > 9 ? "9+" : String(n));

/** Pastille de non lus (maquettes M-Messages, B-Messagerie). Rien sous 1. */
export function Pastille({ n, libelle, className }: { n: number; libelle: string; className?: string }) {
  if (n < 1) return null;
  return (
    <span
      className={cx(
        "inline-flex h-5 min-w-5 flex-none items-center justify-center rounded-full bg-brand-600 px-1.5 text-xs leading-none font-bold text-card",
        className,
      )}
    >
      {textePastille(n)}
      <span className="sr-only"> {libelle}</span>
    </span>
  );
}
