import Link from "next/link";
import { notFound } from "next/navigation";
import StockView from "@/components/StockView";
import { cleanTicker } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function StockPage({ params }: { params: Promise<{ ticker: string }> }) {
  const { ticker } = await params;
  const sym = cleanTicker(decodeURIComponent(ticker));
  if (!sym) notFound();
  return (
    <>
      <Link href="/signals" className="text-sm font-semibold text-blue-700">← Back to signals</Link>
      <StockView exchange={sym.exchange} ticker={sym.ticker} />
    </>
  );
}
