import { assoCourante, initiales, ROLES, type MaStructure } from "@/features/structure/mes-structures";
import { ChangerAsso, type AssoChoix } from "./ChangerAsso";

const versChoix = (s: MaStructure): AssoChoix => ({ id: s.id, nom: s.nom, role: ROLES[s.role_code] ?? s.role_code, initiales: initiales(s.nom) });

/** Lit mes assos côté serveur puis affiche le sélecteur. */
export async function ChangerAssoServeur({ variante }: { variante: "mobile" | "bureau" }) {
  const { ouvertes, courante } = await assoCourante();
  return <ChangerAsso assos={ouvertes.map(versChoix)} courante={courante && versChoix(courante)} variante={variante} />;
}
