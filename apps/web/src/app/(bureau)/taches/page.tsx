import { redirect } from "next/navigation";

// Les tâches sont maintenant l'onglet « Mes tâches » de l'agenda (maquette M-Agenda).
export default function TachesPage() {
  redirect("/agenda?vue=taches");
}
