import type { Metadata } from "next";
import { NouvelleConversation } from "@/features/messagerie/components/NouvelleConversation";

export const metadata: Metadata = { title: "Nouvelle conversation" };

export default function NouvelleConversationPage() {
  return <NouvelleConversation />;
}