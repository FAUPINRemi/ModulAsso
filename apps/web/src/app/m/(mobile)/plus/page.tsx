import type { Metadata } from "next";
import { MenuPlus } from "@/features/plus/components/MenuPlus";

export const metadata: Metadata = { title: "Plus" };

export default function PlusPage() {
  return <MenuPlus />;
}
