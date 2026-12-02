import { redirect } from "next/navigation";

// Le proxy fait déjà ce choix. Ici on le refait au cas où la page est servie sans lui.
export default function Home() {
  redirect("/connexion");
}
