import type { Metadata } from "next";
import { InviterBenevole } from "@/features/invitations/components/InviterBenevole";

export const metadata: Metadata = { title: "Inviter un bénévole" };

export default function InviterPage() {
  return <InviterBenevole />;
}
