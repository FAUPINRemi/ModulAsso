import type { Metadata } from "next";
import { Profil } from "@/features/profil/components/Profil";

export const metadata: Metadata = { title: "Mon profil" };

export default function ProfilPage() {
  return <Profil vue="bureau" />;
}
