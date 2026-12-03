import { redirect } from "next/navigation";

// Le proxy a déjà renvoyé les non connectés vers /connexion et la vue mobile vers /m :
// arriver ici, c'est forcément un bureau connecté.
export default function Home() {
  redirect("/tableau-de-bord");
}
