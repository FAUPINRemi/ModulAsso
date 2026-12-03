import { redirect } from "next/navigation";
import { structureCourante } from "@/lib/session";

// Le proxy a déjà renvoyé les non connectés vers /connexion et la vue mobile vers /m :
// arriver ici, c'est forcément un bureau connecté. Reste à vérifier qu'une structure a
// été choisie (en-tête X-Structure de tous les appels API suivants).
export default async function Home() {
  redirect((await structureCourante()) ? "/tableau-de-bord" : "/choisir-structure");
}
