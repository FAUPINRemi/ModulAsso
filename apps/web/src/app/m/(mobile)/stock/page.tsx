import type { Metadata } from "next";
import { ArticlesListe } from "@/features/stock/components/ArticlesListe";

export const metadata: Metadata = { title: "Stock" };

export default function StockMobilePage() {
  return <ArticlesListe />;
}
