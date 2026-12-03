import type { Metadata } from "next";
import { Conversation } from "@/features/messagerie/components/Conversation";

export const metadata: Metadata = { title: "Conversation" };

export default async function ConversationMobilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Conversation id={id} />;
}
