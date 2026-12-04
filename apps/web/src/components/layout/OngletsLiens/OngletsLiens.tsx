import { LienVue } from "@/components/layout/Vue";
import { cx } from "@/lib/cx";

export type Onglet = { cle: string; label: string; href: string };

/** Onglets en liens (maquette : segment noir pour l'onglet actif). Le préfixe /m est ajouté en vue mobile. */
export function OngletsLiens({ onglets, actif, label }: { onglets: Onglet[]; actif: string; label: string }) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="mb-4 grid max-w-md overflow-hidden rounded-xl border border-line-strong"
      style={{ gridTemplateColumns: `repeat(${onglets.length}, minmax(0, 1fr))` }}
    >
      {onglets.map((o, i) => (
        <LienVue
          key={o.cle}
          href={o.href}
          role="tab"
          aria-selected={actif === o.cle}
          className={cx(
            "flex min-h-11 items-center justify-center text-[15px] font-bold",
            i > 0 && "border-l border-line-strong",
            actif === o.cle ? "bg-ink text-white" : "bg-card text-ink hover:bg-brand-50",
          )}
        >
          {o.label}
        </LienVue>
      ))}
    </div>
  );
}
