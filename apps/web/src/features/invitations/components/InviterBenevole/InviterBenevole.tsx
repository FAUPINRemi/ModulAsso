import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { EnTetePage } from "@/components/layout/EnTetePage";
import { Badge } from "@/components/ui/Badge";
import { supprimerInvitationAction } from "@/features/invitations/actions";
import { InviterForm } from "@/features/invitations/components/InviterForm";
import { assoCourante } from "@/features/structure/mes-structures";
import { apiFetch } from "@/lib/api";
import { jetonAcces, structureCourante } from "@/lib/session";

type Invitation = { id: string; email: string | null; role_libelle: string; expire_le: string };

const date = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });

/** Inviter un bénévole et suivre les liens encore valables. Dirigeant et responsable. */
export async function InviterBenevole() {
  const { courante } = await assoCourante();
  const role = courante?.role_code;
  if (role !== "dirigeant" && role !== "responsable") notFound();

  const invitations = await apiFetch<Invitation[]>("/invitations", { jeton: await jetonAcces(), structureId: await structureCourante() });

  return (
    <>
      <EnTetePage titre="Inviter un bénévole" retour="/benevoles" />
      <div className="flex max-w-xl flex-col gap-6">
        <InviterForm dirigeant={role === "dirigeant"} />

        <section>
          <h2 className="mb-2 text-[17px] font-bold text-ink">Liens en attente</h2>
          {invitations.length === 0 ? (
            <p className="text-[15px] text-muted">Aucun lien en attente.</p>
          ) : (
            <ul className="flex flex-col overflow-hidden rounded-2xl border border-line bg-card">
              {invitations.map((i, n) => (
                <li key={i.id} className={`flex items-center gap-3 px-4 py-3 ${n > 0 ? "border-t border-line" : ""}`}>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-bold text-ink">{i.email ?? "Lien ouvert à tous"}</p>
                    <p className="text-[13px] text-muted">Valable jusqu&apos;au {date(i.expire_le)}</p>
                  </div>
                  <Badge>{i.role_libelle}</Badge>
                  <form action={supprimerInvitationAction}>
                    <input type="hidden" name="id" value={i.id} />
                    <button
                      type="submit"
                      aria-label={`Annuler l'invitation ${i.email ?? ""}`}
                      className="flex size-11 items-center justify-center rounded-xl text-muted hover:bg-danger-soft hover:text-danger-strong"
                    >
                      <Trash2 className="size-5" aria-hidden />
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
