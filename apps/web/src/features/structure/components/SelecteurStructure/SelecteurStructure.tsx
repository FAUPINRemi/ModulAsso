import { redirect } from "next/navigation";
import { choisirStructureAction } from "@/features/structure/actions";
import { BoutonChoisirAsso } from "@/features/structure/components/BoutonChoisirAsso";
import { estOuverte, mesStructures } from "@/features/structure/mes-structures";
import { apiFetch } from "@/lib/api";
import { cx } from "@/lib/cx";
import { jetonAcces } from "@/lib/session";

const ROLES: Record<string, string> = { dirigeant: "Dirigeant", responsable: "Responsable", benevole: "Bénévole" };
const TONS = ["bg-brand-50 text-brand-800", "bg-maybe-soft text-maybe-strong", "bg-ok-soft text-ok-strong"];

/** Deux initiales tirées des mots de plus de 3 lettres : « Club de rando des Coteaux » donne CR. */
function initiales(nom: string): string {
  const mots = nom.split(/\s+/).filter((m) => m.length > 3);
  return (mots.length ? mots.slice(0, 2).map((m) => m[0]).join("") : nom.slice(0, 2)).toUpperCase();
}

/** Maquette M-ChoisirAsso : choix de la structure courante (en-tête X-Structure de chaque appel). */
export async function SelecteurStructure() {
  const jeton = await jetonAcces();
  const [structures, profil] = await Promise.all([
    mesStructures(),
    apiFetch<{ prenom: string | null }>("/moi", { jeton }),
  ]);
  const ouvertes = structures.filter(estOuverte);
  if (ouvertes.length === 0) redirect("/aucune-asso");

  return (
    <div className="flex flex-1 flex-col gap-[18px] px-5 pt-14 pb-6">
      <div>
        <h1 className="text-[26px] font-bold leading-tight text-ink">Bonjour{profil.prenom ? ` ${profil.prenom}` : ""}</h1>
        <p className="mt-1.5 text-muted">
          {ouvertes.length === 1
            ? "Vous faites partie d'une association. Ouvrez-la pour commencer."
            : `Vous faites partie de ${ouvertes.length} associations. Laquelle voulez-vous ouvrir ?`}
        </p>
      </div>
      <ul className="flex flex-col gap-2.5">
        {ouvertes.map((s, i) => (
          <li key={s.id}>
            <form action={choisirStructureAction}>
              <input type="hidden" name="structure_id" value={s.id} />
              <BoutonChoisirAsso
                className="flex w-full items-center gap-3.5 rounded-2xl border border-line p-3.5 text-left transition-colors hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-600"
              >
                <span
                  aria-hidden
                  className={cx("flex size-12 flex-none items-center justify-center rounded-[14px] text-lg font-bold", TONS[i % TONS.length])}
                >
                  {initiales(s.nom)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[17px] font-bold text-ink">{s.nom}</span>
                  <span className="block text-sm text-muted">{ROLES[s.role_code] ?? s.role_code}</span>
                </span>
              </BoutonChoisirAsso>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
