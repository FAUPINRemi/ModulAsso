import { definirDisponibiliteAction } from "@/features/planning/disponibilites-actions";
import { cx } from "@/lib/cx";

export type StatutDispo = "dispo" | "peut_etre" | "non";

const CHOIX: { statut: StatutDispo; label: string; actif: string }[] = [
  { statut: "dispo", label: "Oui", actif: "bg-ok-strong text-white" },
  { statut: "peut_etre", label: "Peut-être", actif: "bg-maybe-soft text-maybe-strong" },
  { statut: "non", label: "Non", actif: "bg-off-strong text-white" },
];

/** Maquette M-Dispos : Oui, Peut-être, Non pour un jour. Le choix est enregistré dès le clic. */
export function ChoixDispo({ jour, statut, libelle }: { jour: string; statut: StatutDispo | undefined; libelle: string }) {
  return (
    <form action={definirDisponibiliteAction} role="group" aria-label={`Disponible ${libelle} ?`} className="grid grid-cols-[1fr_1.25fr_1fr] gap-[3px] rounded-xl bg-off-soft p-[3px]">
      <input type="hidden" name="jour" value={jour} />
      {CHOIX.map((c) => (
        <button
          key={c.statut}
          type="submit"
          name="statut"
          value={c.statut}
          aria-pressed={statut === c.statut}
          className={cx("min-h-11 rounded-[10px] text-[15px] font-bold", statut === c.statut ? c.actif : "text-off-strong hover:bg-card")}
        >
          {c.label}
        </button>
      ))}
    </form>
  );
}
