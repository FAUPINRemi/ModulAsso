import { Check, Trash2 } from "lucide-react";
import { Vide } from "@/features/accueil/components/BlocsAccueil";
import { dateCourte, jourParis, type Tache } from "@/features/accueil/donnees";
import { basculerTacheAction, creerTacheAction, supprimerTacheAction } from "@/features/planning/taches-actions";
import { apiFetch } from "@/lib/api";
import { cx } from "@/lib/cx";
import { estDirigeant } from "@/lib/role";
import { jetonAcces, structureCourante } from "@/lib/session";

/** Maquette M-Agenda, onglet Mes tâches : une case à cocher, la tâche, la date. */
export async function TachesListe() {
  const jeton = await jetonAcces();
  const structureId = await structureCourante();
  const [taches, dirigeant] = await Promise.all([apiFetch<Tache[]>("/taches", { jeton, structureId }), estDirigeant()]);
  const aujourdhui = jourParis(new Date());
  // Les tâches à faire d'abord, les faites en bas.
  const triees = [...taches].sort((a, b) => Number(Boolean(a.faite_le)) - Number(Boolean(b.faite_le)));

  return (
    <div className="flex flex-col gap-4">
      {triees.length === 0 ? (
        <Vide>Rien à faire pour l&apos;instant.</Vide>
      ) : (
        <section aria-label="Mes tâches" className="flex flex-col gap-2">
          <h2 className="flex justify-between text-[15px] font-bold text-muted">
            Tâche<span>Pour le</span>
          </h2>
          <ul className="rounded-2xl border border-line bg-card [&>li+li]:border-t [&>li+li]:border-line">
            {triees.map((t) => {
              const enRetard = !t.faite_le && t.echeance_le && jourParis(t.echeance_le) < aujourdhui;
              return (
                <li key={t.id} className="flex min-h-14 items-center gap-3 px-3 py-1">
                  <form action={basculerTacheAction}>
                    <input type="hidden" name="id" value={t.id} />
                    <input type="hidden" name="faite" value={t.faite_le ? "1" : "0"} />
                    <button
                      type="submit"
                      aria-pressed={Boolean(t.faite_le)}
                      aria-label={t.faite_le ? `Remettre à faire : ${t.titre}` : `Marquer comme faite : ${t.titre}`}
                      className={cx(
                        "flex size-[22px] items-center justify-center rounded-[5px] border-2",
                        t.faite_le ? "border-brand-600 bg-brand-600 text-white" : "border-line-strong bg-card",
                      )}
                    >
                      {t.faite_le && <Check className="size-4" strokeWidth={3} aria-hidden />}
                    </button>
                  </form>
                  <span className={cx("flex-1", t.faite_le ? "text-muted line-through" : "text-ink")}>{t.titre}</span>
                  <span className={cx("text-sm", enRetard ? "font-bold text-maybe-strong" : "text-muted")}>
                    {t.faite_le ? "Fait" : t.echeance_le ? dateCourte(t.echeance_le) : ""}
                  </span>
                  {dirigeant && (
                    <form action={supprimerTacheAction}>
                      <input type="hidden" name="id" value={t.id} />
                      <button type="submit" aria-label={`Supprimer : ${t.titre}`} className="flex size-11 items-center justify-center rounded-xl text-muted hover:bg-danger-soft hover:text-danger-strong">
                        <Trash2 className="size-[18px]" aria-hidden />
                      </button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <form action={creerTacheAction} className="flex items-end gap-2">
        <label className="flex flex-1 flex-col gap-1.5">
          <span className="text-[15px] font-bold text-ink">Ajouter une tâche</span>
          <input name="titre" required className="min-h-[50px] rounded-xl border border-line-strong bg-card px-3.5 text-base" />
        </label>
        <button type="submit" className="min-h-[50px] rounded-xl bg-brand-600 px-4 font-bold text-white hover:bg-brand-700">
          Ajouter
        </button>
      </form>
    </div>
  );
}
