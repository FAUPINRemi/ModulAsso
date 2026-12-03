import type { ReactNode } from "react";
import { exigerModule } from "@/lib/modules";

export default async function StockLayout({ children }: { children: ReactNode }) {
  await exigerModule("stock");

  return children;
}
