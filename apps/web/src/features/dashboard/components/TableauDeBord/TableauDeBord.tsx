import { AccueilBenevole } from "@/features/accueil/components/AccueilBenevole";
import { AccueilDirigeant } from "@/features/accueil/components/AccueilDirigeant";
import { mesStructures } from "@/features/structure/mes-structures";
import { modulesActifs } from "@/lib/modules";
import { structureCourante } from "@/lib/session";

/**
 * Accueil selon le rôle dans l'asso courante (maquettes Main et M-Dirigeant) :
 * un bénévole voit ce qui le concerne, un dirigeant ou un responsable ce qui demande une décision.
 * Le rôle ne sert qu'à l'affichage : l'API revérifie les droits de chaque action.
 */
export async function TableauDeBord() {
  const [structures, modules, id] = await Promise.all([mesStructures(), modulesActifs(), structureCourante()]);
  const asso = structures.find((s) => s.id === id);
  const nomAsso = asso?.nom ?? "Mon association";
  const encadrant = asso?.role_code === "dirigeant" || asso?.role_code === "responsable";

  return (
    <div className="mx-auto w-full max-w-2xl">
      {encadrant ? <AccueilDirigeant nomAsso={nomAsso} modules={modules} /> : <AccueilBenevole nomAsso={nomAsso} modules={modules} />}
    </div>
  );
}
