import type { Metadata } from "next";
import { ConversationsListe } from "@/features/messagerie/components/ConversationsListe";

export const metadata: Metadata = { title: "Messagerie" };

export default function MessagerieMobilePage() {
  return <ConversationsListe />;
}
