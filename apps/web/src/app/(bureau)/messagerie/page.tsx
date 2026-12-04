import type { Metadata } from "next";
import { MessagerieBureau } from "@/features/messagerie/components/MessagerieBureau";

export const metadata: Metadata = { title: "Messagerie" };

export default function MessageriePage() {
  return <MessagerieBureau />;
}