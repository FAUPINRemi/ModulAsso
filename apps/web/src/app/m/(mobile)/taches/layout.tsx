import type { ReactNode } from "react";
import { exigerModule } from "@/lib/modules";

export default async function TachesLayout({ children }: { children: ReactNode }) {
  await exigerModule("planning");

  return children;
}
