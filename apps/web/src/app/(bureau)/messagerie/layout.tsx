import type { ReactNode } from "react";
import { exigerModule } from "@/lib/modules";

export default async function MessagerieLayout({ children }: { children: ReactNode }) {
  await exigerModule("messagerie");

  return children;
}
