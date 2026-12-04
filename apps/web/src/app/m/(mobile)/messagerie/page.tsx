import type { Metadata } from "next";
import { MessagesMobile } from "@/features/messagerie/components/MessagerieMobile";

export const metadata: Metadata = { title: "Messages" };

export default function MessagesPage() {
  return <MessagesMobile />;
}