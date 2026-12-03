import type { Metadata } from "next";
import { ArticleDetail } from "@/features/stock/components/ArticleDetail";

export const metadata: Metadata = { title: "Article" };

export default async function StockArticleMobilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ArticleDetail id={id} />;
}
