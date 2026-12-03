import type { Metadata } from "next";
import { MessagerieBureau } from "@/features/messagerie/components/MessagerieBureau";

export const metadata: Metadata = { title: "Conversation" };

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MessagerieBureau id={id} />;
}