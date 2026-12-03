import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { changerRoleAction, changerStatutAction } from "@/features/benevoles/actions";
import { ROLES } from "@/features/structure/mes-structures";
import type { Membre } from "./FicheBenevole";

/** Réglages du dirigeant sur un membre : rôle, suspension, départ. */
export function ActionsMembre({ membre, roles }: { membre: Membre; roles: { id: string; code: string; libelle: string }[] }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-line bg-card p-4">
      <h2 className="text-[17px] font-bold text-ink">Gérer ce membre</h2>

      <form action={changerRoleAction} className="flex items-end gap-2">
        <input type="hidden" name="id" value={membre.id} />
        <label className="flex flex-1 flex-col gap-1.5 text-sm font-semibold text-ink">
          Rôle
          <Select name="role_id" defaultValue={membre.role_id}>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {ROLES[r.code] ?? r.libelle}
              </option>
            ))}
          </Select>
        </label>
        <Button type="submit" variant="secondary">
          Enregistrer
        </Button>
      </form>

      <div className="flex flex-wrap gap-2">
        <form action={changerStatutAction}>
          <input type="hidden" name="id" value={membre.id} />
          <input type="hidden" name="statut" value={membre.statut === "actif" ? "suspendu" : "actif"} />
          <Button type="submit" variant="secondary">
            {membre.statut === "actif" ? "Suspendre" : "Réactiver"}
          </Button>
        </form>
        {membre.statut !== "parti" && (
          <form action={changerStatutAction}>
            <input type="hidden" name="id" value={membre.id} />
            <input type="hidden" name="statut" value="parti" />
            <Button type="submit" variant="danger">
              Retirer de l&apos;asso
            </Button>
          </form>
        )}
      </div>
      <p className="text-[13px] text-muted">Un membre suspendu garde son compte mais ne voit plus l&apos;asso. Retiré, il pourra revenir par une nouvelle invitation.</p>
    </section>
  );
}
