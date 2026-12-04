import { redirect } from "next/navigation";

// Les groupes sont maintenant l'onglet « Équipes » de la page Bénévoles (maquette).
export default function GroupesMobilePage() {
  redirect("/m/benevoles?vue=equipes");
}
