import { EnTetePage } from "@/components/layout/EnTetePage";
import { membresActifs } from "@/features/messagerie/donnees";
import { lireMoi } from "@/lib/moi";
import { NouvelleConversationForm } from "./NouvelleConversationForm";

/** Nouvelle conversation (bouton « Nouvelle » de M-Messages, « + » de B-Messagerie). */
export async function NouvelleConversation() {
  const [membres, moi] = await Promise.all([membresActifs(), lireMoi()]);
  const autres = membres.filter((m) => m.utilisateur_id !== moi.id);

  return (
    <>
      <EnTetePage titre="Nouvelle conversation" retour="/messagerie" />
      <NouvelleConversationForm membres={autres} />
    </>
  );
}
