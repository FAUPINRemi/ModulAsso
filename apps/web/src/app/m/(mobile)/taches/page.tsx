import { redirect } from "next/navigation";

// Les tâches sont maintenant l'onglet « Mes tâches » de l'agenda (maquette M-Agenda).
export default function TachesMobilePage() {
  redirect("/m/agenda?vue=taches");
}
