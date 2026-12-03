import { LogOut, Monitor, ShieldCheck, Smartphone } from "lucide-react";
import Link from "next/link";
import { EnTetePage } from "@/components/layout/EnTetePage";
import { Avatar } from "@/components/ui/Avatar";
import { deconnecterAction } from "@/features/auth/actions";
import { choisirVueAction } from "@/features/profil/actions";
import { assoCourante, ROLES } from "@/features/structure/mes-structures";
import { lireMoi } from "@/lib/moi";
import { cx } from "@/lib/cx";

const VUES = [
  { vue: "mobile", label: "Vue téléphone", icone: Smartphone },
  { vue: "bureau", label: "Vue ordinateur", icone: Monitor },
] as const;

/** Maquette Mon profil : la personne, l'affichage et la déconnexion. `vue` est la vue en cours. */
export async function Profil({ vue }: { vue: "mobile" | "bureau" }) {
  const [moi, { courante }] = await Promise.all([lireMoi(), assoCourante()]);
  const nom = [moi.prenom, moi.nom].filter(Boolean).join(" ") || moi.email;

  return (
    <>
      <EnTetePage titre="Mon profil" />
      <div className="flex max-w-xl flex-col gap-4">
        <section className="flex items-center gap-3 rounded-2xl border border-line bg-card p-4">
          <Avatar name={nom} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[17px] font-bold text-ink">{nom}</p>
            <p className="truncate text-[13px] text-muted">{moi.email}</p>
            {courante && (
              <p className="truncate text-[13px] text-muted">
                {ROLES[courante.role_code] ?? courante.role_code} · {courante.nom}
              </p>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-card p-4">
          <h2 className="mb-1 text-[17px] font-bold text-ink">Affichage</h2>
          <p className="mb-3 text-[13px] text-muted">Choisis la présentation qui te convient sur cet appareil.</p>
          <div className="grid grid-cols-2 gap-2">
            {VUES.map(({ vue: v, label, icone: Icone }) => (
              <form key={v} action={choisirVueAction}>
                <input type="hidden" name="vue" value={v} />
                <button
                  type="submit"
                  aria-pressed={vue === v}
                  className={cx(
                    "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border text-[15px] font-bold",
                    vue === v ? "border-brand-700 bg-brand-50 text-brand-700" : "border-line-strong bg-card text-ink hover:bg-brand-50",
                  )}
                >
                  <Icone className="size-5" aria-hidden />
                  {label}
                </button>
              </form>
            ))}
          </div>
        </section>

        {moi.est_super_admin && (
          <Link
            href="/admin"
            className="flex min-h-12 items-center gap-3 rounded-2xl border border-line bg-card px-4 text-[15px] font-bold text-ink hover:bg-brand-50"
          >
            <ShieldCheck className="size-5 text-brand-700" aria-hidden />
            Console plateforme (équipe Alvéo)
          </Link>
        )}

        <form action={deconnecterAction}>
          <button
            type="submit"
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-line-strong bg-card text-[15px] font-bold text-danger-strong hover:bg-danger-soft"
          >
            <LogOut className="size-5" aria-hidden />
            Se déconnecter
          </button>
        </form>
      </div>
    </>
  );
}
