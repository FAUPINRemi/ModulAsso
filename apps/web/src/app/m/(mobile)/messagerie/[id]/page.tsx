import type { Metadata } from "next";
import { ConversationMobile } from "@/features/messagerie/components/MessagerieMobile";

export const metadata: Metadata = { title: "Conversation" };

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ConversationMobile id={id} />;
}